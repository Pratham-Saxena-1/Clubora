const { removeUpload, discardReqFiles } = require('../utils/uploads');
const Club = require('../models/Club');
const Membership = require('../models/Membership');
const Event = require('../models/Event');
const User = require('../models/User');

// Older account deletions may have left membership links without a user.
async function countCurrentMembers(clubId) {
  const [result] = await Membership.aggregate([
    { $match: { clubId } },
    { $lookup: {
      from: User.collection.name, localField: 'userId', foreignField: '_id',
      pipeline: [{ $project: { _id: 1 } }], as: 'member'
    } },
    { $match: { 'member.0': { $exists: true } } },
    { $count: 'count' }
  ]);
  return result?.count || 0;
}

function formatEnrichedClub(club, membershipCount, activeEvents) {
  const teamCount = club.teamMembers ? club.teamMembers.length : 0;
  return {
    ...club.toObject(),
    memberCount: membershipCount + teamCount,
    eventsHosted: activeEvents,
  };
}

async function enrichClub(club) {
  const [membershipCount, activeEvents] = await Promise.all([
    countCurrentMembers(club._id),
    Event.countDocuments({ clubId: club._id, dateTime: { $gte: new Date() } }),
  ]);
  return formatEnrichedClub(club, membershipCount, activeEvents);
}

async function enrichClubs(clubs) {
  if (!clubs.length) return [];
  const clubIds = clubs.map((club) => club._id);
  const now = new Date();

  const [membershipCounts, activeEventCounts] = await Promise.all([
    Membership.aggregate([
      { $match: { clubId: { $in: clubIds } } },
      {
        $lookup: {
          from: User.collection.name,
          localField: 'userId',
          foreignField: '_id',
          pipeline: [{ $project: { _id: 1 } }],
          as: 'member',
        },
      },
      { $match: { 'member.0': { $exists: true } } },
      { $group: { _id: '$clubId', count: { $sum: 1 } } },
    ]),
    Event.aggregate([
      { $match: { clubId: { $in: clubIds }, dateTime: { $gte: now } } },
      { $group: { _id: '$clubId', count: { $sum: 1 } } },
    ]),
  ]);

  const membersByClub = new Map(membershipCounts.map((row) => [String(row._id), row.count]));
  const eventsByClub = new Map(activeEventCounts.map((row) => [String(row._id), row.count]));

  return clubs.map((club) => {
    const id = String(club._id);
    return formatEnrichedClub(club, membersByClub.get(id) || 0, eventsByClub.get(id) || 0);
  });
}

async function populateAndEnrichClub(clubId) {
  const populated = await Club.findById(clubId).populate('hostId', 'name profilePic email contactNumber settings');
  return populated ? enrichClub(populated) : null;
}

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

exports.getClubs = async (req, res, next) => {
  try {
    const rawSearch = req.validatedQuery?.search ?? req.query?.search;
    const search = typeof rawSearch === 'string' ? rawSearch.trim() : '';
    let query = {};
    if (search) {
      const safePattern = escapeRegex(search);
      query = {
        $or: [
          { name: { $regex: safePattern, $options: 'i' } },
          { categories: { $regex: safePattern, $options: 'i' } }
        ]
      };
    }
    const clubs = await Club.find(query).populate('hostId', 'name profilePic email contactNumber settings');
    const enrichedClubs = await enrichClubs(clubs);
    res.json(enrichedClubs);
  } catch (error) {
    next(error);
  }
};

exports.getClub = async (req, res, next) => {
  try {
    const club = await Club.findById(req.params.id).populate('hostId', 'name profilePic email contactNumber settings');
    if (!club) {
      return res.status(404).json({ error: { message: 'Club not found', code: 'NOT_FOUND' } });
    }
    res.json(await enrichClub(club));
  } catch (error) {
    next(error);
  }
};

exports.getMyClub = async (req, res, next) => {
  try {
    const club = await Club.findOne({ hostId: req.user.id }).populate('hostId', 'name profilePic email contactNumber settings');
    if (!club) {
      return res.status(404).json({ error: { message: 'Club not found', code: 'NOT_FOUND' } });
    }
    res.json(await enrichClub(club));
  } catch (error) {
    next(error);
  }
};

exports.createClub = async (req, res, next) => {
  try {
    const created = await Club.create({
      ...req.body,
      hostId: req.user.id
    });
    const club = await Club.findById(created._id).populate('hostId', 'name profilePic email contactNumber settings');
    res.status(201).json(await enrichClub(club));
  } catch (error) {
    next(error);
  }
};

exports.updateClub = async (req, res, next) => {
  try {
    const updated = await Club.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!updated) {
      return res.status(404).json({ error: { message: 'Club not found', code: 'NOT_FOUND' } });
    }
    res.json(await populateAndEnrichClub(updated._id));
  } catch (error) {
    next(error);
  }
};

exports.addTeamMember = async (req, res, next) => {
  try {
    const { name, role, registrationNumber, contactNumber, email, level } = req.body;
    let photoUrl;
    if (req.file) {
      photoUrl = `/uploads/team-members/${req.file.filename}`;
    }

    const club = await Club.findById(req.params.id);
    if (!club) {
      discardReqFiles(req);
      return res.status(404).json({ error: { message: 'Club not found' } });
    }
    if (club.hostId.toString() !== req.user.id) {
      discardReqFiles(req);
      return res.status(403).json({ error: { message: 'Forbidden' } });
    }

    club.teamMembers.push({
      name,
      role,
      registrationNumber,
      contactNumber,
      email,
      level: level ? parseInt(level, 10) : 1,
      photoUrl,
    });
    await club.save();
    res.status(201).json(await populateAndEnrichClub(club._id));
  } catch (error) {
    discardReqFiles(req);
    next(error);
  }
};

exports.removeTeamMember = async (req, res, next) => {
  try {
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ error: { message: 'Club not found' } });
    if (club.hostId.toString() !== req.user.id) return res.status(403).json({ error: { message: 'Forbidden' } });

    const previous = club.teamMembers.id(req.params.memberId)?.photoUrl;
    club.teamMembers.pull(req.params.memberId);
    await club.save();
    removeUpload(previous);
    res.status(200).json(await populateAndEnrichClub(club._id));
  } catch (error) {
    next(error);
  }
};

exports.uploadLogo = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: { message: 'Please upload an image', code: 'BAD_REQUEST' } });
    }
    const existing = await Club.findById(req.params.id);
    if (!existing) {
      discardReqFiles(req);
      return res.status(404).json({ error: { message: 'Club not found', code: 'NOT_FOUND' } });
    }
    const previous = existing.logo;

    const filePath = `/uploads/logos/${req.file.filename}`;
    existing.logo = filePath;
    await existing.save();
    removeUpload(previous);

    res.json(await populateAndEnrichClub(existing._id));
  } catch (error) {
    discardReqFiles(req);
    next(error);
  }
};

exports.getMembers = async (req, res, next) => {
  try {
    const members = await Membership.find({ clubId: req.params.id }).populate('userId', 'name email profilePic');
    res.json(members.filter(member => member.userId));
  } catch (error) {
    next(error);
  }
};

exports.addMember = async (req, res, next) => {
  try {
    const { userId, role } = req.body;
    const membership = await Membership.create({
      clubId: req.params.id,
      userId,
      role: role || 'Member'
    });
    res.status(201).json(membership);
  } catch (error) {
    next(error);
  }
};

exports.removeMember = async (req, res, next) => {
  try {
    const membership = await Membership.findOneAndDelete({
      clubId: req.params.id,
      userId: req.params.userId
    });
    if (!membership) {
      return res.status(404).json({ error: { message: 'Membership not found', code: 'NOT_FOUND' } });
    }
    res.json({ message: 'Member removed' });
  } catch (error) {
    next(error);
  }
};

exports.createGallery = async (req, res, next) => {
  try {
    const { title, date, description } = req.body;
    const club = await Club.findById(req.params.id);
    if (!club) {
      discardReqFiles(req);
      return res.status(404).json({ error: { message: 'Club not found' } });
    }
    if (club.hostId.toString() !== req.user.id) {
      discardReqFiles(req);
      return res.status(403).json({ error: { message: 'Forbidden' } });
    }

    let images = [];
    let thumbnailUrl;

    if (req.files) {
      if (req.files.galleryImages && req.files.galleryImages.length > 0) {
        images = req.files.galleryImages.map(file => `/uploads/gallery/${file.filename}`);
      }
      if (req.files.thumbnailImage && req.files.thumbnailImage.length > 0) {
        thumbnailUrl = `/uploads/gallery/${req.files.thumbnailImage[0].filename}`;
      }
    }

    club.galleries.push({
      title,
      date: new Date(date),
      description,
      thumbnailUrl,
      images
    });

    await club.save();
    res.status(201).json(await populateAndEnrichClub(club._id));
  } catch (error) {
    discardReqFiles(req);
    next(error);
  }
};

exports.removeGallery = async (req, res, next) => {
  try {
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ error: { message: 'Club not found' } });
    if (club.hostId.toString() !== req.user.id) return res.status(403).json({ error: { message: 'Forbidden' } });

    const gallery = club.galleries.id(req.params.galleryId);
    const files = gallery ? [gallery.thumbnailUrl, ...gallery.images] : [];
    club.galleries.pull(req.params.galleryId);
    await club.save();
    files.forEach(removeUpload);

    res.json({ message: 'Gallery removed successfully', club: await populateAndEnrichClub(club._id) });
  } catch (error) {
    next(error);
  }
};

exports.addGalleryImages = async (req, res, next) => {
  try {
    const club = await Club.findById(req.params.id);
    if (!club) {
      discardReqFiles(req);
      return res.status(404).json({ error: { message: 'Club not found' } });
    }

    const gallery = club.galleries.id(req.params.galleryId);
    if (!gallery) {
      discardReqFiles(req);
      return res.status(404).json({ error: { message: 'Gallery not found' } });
    }

    if (req.files && req.files.length > 0) {
      const newImages = req.files.map(file => `/uploads/gallery/${file.filename}`);
      gallery.images.push(...newImages);
      await club.save();
    }

    res.status(200).json(await populateAndEnrichClub(club._id));
  } catch (error) {
    discardReqFiles(req);
    next(error);
  }
};

exports.removeGalleryImage = async (req, res, next) => {
  try {
    const club = await Club.findById(req.params.id);
    if (!club) return res.status(404).json({ error: { message: 'Club not found' } });

    const gallery = club.galleries.id(req.params.galleryId);
    if (!gallery) return res.status(404).json({ error: { message: 'Gallery not found' } });

    const { imageUrl } = req.body;
    const removed = gallery.images.includes(imageUrl);
    gallery.images = gallery.images.filter(img => img !== imageUrl);
    await club.save();
    if (removed && gallery.thumbnailUrl !== imageUrl) removeUpload(imageUrl);
    res.status(200).json(await populateAndEnrichClub(club._id));
  } catch (error) {
    next(error);
  }
};
