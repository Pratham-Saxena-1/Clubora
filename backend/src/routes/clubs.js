const express = require('express');
const { z } = require('zod');
const { getClubs, getClub, getMyClub, createClub, updateClub, uploadLogo, getMembers, addMember, removeMember, addTeamMember, removeTeamMember, createGallery, removeGallery, addGalleryImages, removeGalleryImage } = require('../controllers/clubController');
const { authenticate, authorize, authorizeOwner } = require('../middleware/auth');
const { validate, validateQuery } = require('../middleware/validate');
const upload = require('../middleware/upload');
const Club = require('../models/Club');

const router = express.Router();

const clubsQuerySchema = z.object({
  search: z.string().trim().max(100).optional(),
});

const clubSchema = z.object({
  name: z.string().trim().min(1, 'Club name is required').max(120),
  description: z.string().optional(),
  categories: z.array(z.string()).optional(),
  contactNumber: z.string().optional(),
  instagram: z.string().optional(),
  establishedYear: z.coerce.number().int().min(1800).max(2100).optional(),
});

const teamMemberSchema = z.object({
  name: z.string().trim().min(1, 'Member name is required').max(120),
  role: z.string().trim().max(100).optional(),
  registrationNumber: z.string().trim().max(60).optional(),
  contactNumber: z.string().trim().max(30).optional(),
  email: z.string().trim().max(150).optional(),
  level: z.coerce.number().int().min(1).max(10).optional(),
});

const gallerySchema = z.object({
  title: z.string().trim().min(1, 'Gallery title is required').max(150),
  date: z.string().min(1, 'Date is required').refine((d) => !Number.isNaN(Date.parse(d)), 'Invalid date'),
  description: z.string().trim().max(1000).optional(),
});

const removeGalleryImageSchema = z.object({
  imageUrl: z.string().trim().min(1, 'Image URL is required'),
});

const memberSchema = z.object({
  userId: z.string(),
  role: z.enum(['Member', 'Officer']).optional(),
});

const isClubOwner = async (req) => {
  const club = await Club.findById(req.params.id);
  return club && club.hostId.toString() === req.user.id;
};

router.get('/my-club', authenticate, getMyClub);
router.get('/', validateQuery(clubsQuerySchema), getClubs);
router.get('/:id', getClub);
router.post('/', authenticate, authorize('Host'), validate(clubSchema), createClub);
router.put('/:id', authenticate, authorizeOwner(isClubOwner), validate(clubSchema), updateClub);
router.post('/:id/logo', authenticate, authorizeOwner(isClubOwner), upload.single('logo'), uploadLogo);
router.post('/:id/team-members', authenticate, authorizeOwner(isClubOwner), upload.single('teamMemberPhoto'), validate(teamMemberSchema), addTeamMember);
router.delete('/:id/team-members/:memberId', authenticate, authorizeOwner(isClubOwner), removeTeamMember);
router.get('/:id/members', authenticate, authorize('Host'), authorizeOwner(isClubOwner), getMembers);
router.post('/:id/members', authenticate, authorizeOwner(isClubOwner), validate(memberSchema), addMember);
router.delete('/:id/members/:userId', authenticate, authorizeOwner(isClubOwner), removeMember);
router.post('/:id/galleries', authenticate, authorizeOwner(isClubOwner), upload.fields([{ name: 'thumbnailImage', maxCount: 1 }, { name: 'galleryImages', maxCount: 10 }]), validate(gallerySchema), createGallery);
router.delete('/:id/galleries/:galleryId', authenticate, authorizeOwner(isClubOwner), removeGallery);
router.post('/:id/galleries/:galleryId/images', authenticate, authorizeOwner(isClubOwner), upload.array('galleryImages', 10), addGalleryImages);
router.delete('/:id/galleries/:galleryId/images', authenticate, authorizeOwner(isClubOwner), validate(removeGalleryImageSchema), removeGalleryImage);

module.exports = router;
