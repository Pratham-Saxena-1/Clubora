import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Image as ImageIcon, Mail, Phone } from 'lucide-react';
import { ClubMark, Collection, CollectionSearch } from '../components/StudentCollection';
import ClubGallery from '../components/ClubGallery';
import { assetUrl } from '../data/studentDashboard';
import './StudentClubs.css';
import StudentPageHeader from '../components/StudentPageHeader';
import HostModal from '../components/HostModal';
import { useToast } from '../context/ToastContext';
import api from '../api/axios';

function StudentClubs() {
  const location = useLocation();
  const [clubs, setClubs] = useState([]);
  const [selectedClub, setSelectedClub] = useState(null);
  const [searchQuery, setSearchQuery] = useState(location.state?.searchQuery || '');
  const [loading, setLoading] = useState(true);
  const [galleryEvent, setGalleryEvent] = useState(null);
  const [memberDetails, setMemberDetails] = useState(null);
  const { addToast } = useToast();

  useEffect(() => {
    if (location.state?.searchQuery !== undefined) {
      setSearchQuery(location.state.searchQuery);
    }
  }, [location.state?.searchQuery]);



  useEffect(() => {
    fetchClubs();
  }, []);

  const fetchClubs = async () => {
    try {
      const { data } = await api.get('/clubs');
      setClubs(data);
    } catch (err) {
      addToast('Failed to load clubs', 'error');
    } finally {
      setLoading(false);
    }
  };

  const filteredClubs = clubs.filter(club => {
    const search = searchQuery.toLowerCase();
    const nameMatch = club.name?.toLowerCase().includes(search);
    const hostMatch = club.hostId?.name?.toLowerCase().includes(search);
    const catMatch = club.categories?.some(c => c.toLowerCase().includes(search));
    return nameMatch || hostMatch || catMatch;
  });

  const getMembersByLevel = () => {
    const levels = {};
    (selectedClub?.teamMembers || []).forEach(m => {
      const lvl = m.level || 1;
      if (!levels[lvl]) levels[lvl] = [];
      levels[lvl].push(m);
    });
    return Object.keys(levels).sort((a, b) => parseInt(a) - parseInt(b)).map(k => levels[k]);
  };

  if (selectedClub) {
    const pastEvents = (selectedClub.galleries || []).map(g => ({
      id: g._id,
      title: g.title,
      date: g.date,
      thumbnailUrl: g.thumbnailUrl,
      images: g.images || []
    }));

    const host = selectedClub.hostId;
    const president = {
      ...host,
      name: host?.name || 'President',
      role: 'President',
      photoUrl: host?.profilePic,
      email: host?.settings?.presidentEmail || host?.email
    };

    return (
      <div className="student-collection club-profile">
        <button type="button" className="club-back" onClick={() => setSelectedClub(null)}>
          <ArrowLeft size={17} /> Back to Directory
        </button>
        <header className="club-banner collection-card">
          <ClubMark club={selectedClub} />
          <div>
            <h1>{selectedClub.name}</h1>
            <ClubCategories club={selectedClub} />
          </div>
        </header>

        <div className="club-layout">
          <section className="collection-card club-about">
            <h2 className="collection-title">About <em>{selectedClub.name}</em></h2>
            <p className="collection-copy">{selectedClub.description || 'No description available for this club.'}</p>
            <ClubStats club={selectedClub} />
            <ClubContacts club={selectedClub} />
          </section>
          <section className="collection-card club-team">
            <h2 className="collection-title">Club Team <em>Hierarchy</em></h2>
            <div className="club-tree">
              {[[president], ...getMembersByLevel()].map((members, level) => (
                <div className="club-level" key={level}>
                  {members.map(member => (
                    <button type="button" key={member._id || member.name} className="club-person"
                      onClick={() => setMemberDetails(member)}>
                      <MemberPhoto member={member} />
                      <span><strong>{member.name}</strong><small>{member.role}</small></span>
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </section>
        </div>

        <section className="club-showcase">
          <h2 className="collection-title">Past Events <em>Showcase</em></h2>
          {!pastEvents.length && <p className="collection-state">No past events to showcase.</p>}
          <div className="collection-grid">
            {pastEvents.map(event => {
              const cover = event.thumbnailUrl || event.images[0];
              const count = event.images.length;
              return (
                <button type="button" className="club-album collection-card" key={event.id} onClick={() => setGalleryEvent(event)}>
                  <span className="club-thumbnail">
                    {cover ? <img loading="lazy" src={assetUrl(cover)} alt="" /> : <ImageIcon size={30} strokeWidth={1.4} />}
                  </span>
                  <span className="club-album-info">
                    <span>
                      <strong>{event.title}</strong>
                      {event.date && <small>{new Date(event.date).toLocaleDateString()}</small>}
                    </span>
                    <span className="collection-tag">{count ? `${count} ${count === 1 ? 'photo' : 'photos'}` : 'No photos'}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {galleryEvent && <ClubGallery event={galleryEvent} onClose={() => setGalleryEvent(null)} />}
        {memberDetails && (
          <div className="club-member-modal">
            <HostModal isOpen onClose={() => setMemberDetails(null)} title="Member Details">
              <div className="club-member-summary">
                <MemberPhoto member={memberDetails} />
                <div>
                  <span className="collection-label">{selectedClub.name}</span>
                  <h3 className="collection-title">{memberDetails.name}</h3>
                  <span className="collection-tag">{memberDetails.role}</span>
                </div>
              </div>
              <dl className="club-member-details">
                <div>
                  <dt><Mail size={16} />Email</dt>
                  <dd>
                    {memberDetails.email ? (
                      <a href={`mailto:${memberDetails.email}`}>{memberDetails.email}</a>
                    ) : 'No email provided'}
                  </dd>
                </div>
                <div>
                  <dt><Phone size={16} />Phone</dt>
                  <dd>
                    {memberDetails.contactNumber ? (
                      <a href={`tel:${memberDetails.contactNumber}`}>{memberDetails.contactNumber}</a>
                    ) : 'No contact number provided'}
                  </dd>
                </div>
              </dl>
            </HostModal>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="student-collection">
      <StudentPageHeader
        title={<>Campus <em>Clubs</em> Directory</>}
        subtitle="Discover student-run clubs, browse their profiles, and find your community."
        action={<CollectionSearch placeholder="Search clubs by name or category..." value={searchQuery} onChange={setSearchQuery} />}
      />
      <Collection loading={loading} label="Loading clubs" empty="No clubs found.">
        {filteredClubs.map(club => (
          <article className="collection-card club-listing" key={club._id}>
            <div className="club-masthead"><ClubMark club={club} /></div>
            <div className="collection-content">
              <h2>{club.name}</h2>
              <ClubCategories club={club} />
              <button type="button" className="club-open" onClick={() => setSelectedClub(club)}>
                View Profile <ArrowUpRight size={19} />
              </button>
            </div>
          </article>
        ))}
      </Collection>
    </div>
  );
}

function ClubCategories({ club }) {
  return (
    <div className="club-categories">
      {club.categories?.length ? club.categories.map((category, index) => (
        <span className="collection-tag" key={index}>{category}</span>
      )) : 'No categories'}
    </div>
  );
}

function ClubStats({ club }) {
  return (
    <dl className="club-stats">
      <div><dt>Members</dt><dd>{club.memberCount || 0}</dd></div>
      <div><dt>Active Events</dt><dd>{club.eventsHosted || 0}</dd></div>
      <div><dt>Est.</dt><dd>{club.establishedYear || '—'}</dd></div>
    </dl>
  );
}

function MemberPhoto({ member }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className="club-portrait" aria-hidden="true">
      {member.photoUrl && !failed ? (
        <img src={assetUrl(member.photoUrl)} alt="" onError={() => setFailed(true)} />
      ) : (member.initials || member.name.split(' ').map(n => n[0]).join('')).slice(0, 2)}
    </span>
  );
}

function ClubContacts({ club }) {
  const host = club.hostId;
  const email = host?.settings?.presidentEmail || host?.email;
  const phone = host?.contactNumber || club.contactNumber;
  const instagram = host?.settings?.instagramUrl || club.instagram;
  return (
    <div className="club-contacts">
      <h3>Connect Contacts</h3>
      <div>
        {(email || club.name) && (
          <a href={`mailto:${email || 'contact@' + club.name.replace(/\s+/g, '').toLowerCase() + '.edu'}`}
            target="_blank" rel="noopener noreferrer"><Mail size={16} />Email</a>
        )}
        {phone && <a href={`tel:${phone}`}><Phone size={16} />Phone</a>}
        {instagram && (
          <a href={host?.settings?.instagramUrl?.startsWith('http') ? instagram : `https://instagram.com/${instagram.replace('@', '')}`}
            target="_blank" rel="noopener noreferrer">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="2" y="2" width="20" height="20" rx="5" />
              <circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="0.5" />
            </svg>Instagram
          </a>
        )}
      </div>
    </div>
  );
}

export default StudentClubs;
