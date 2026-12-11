import { useState, useEffect } from 'react';
import { Users, Calendar, ArrowLeft, Image as ImageIcon, Mail, ChevronRight, ChevronLeft, Search, Phone, X } from 'lucide-react';
import StudentPageHeader from '../components/StudentPageHeader';
import LatticeLoader from '../components/LatticeLoader';
import HostModal from '../components/HostModal';
import { useToast } from '../context/ToastContext';
import api from '../api/axios';

function StudentClubs() {
  const [clubs, setClubs] = useState([]);
  const [selectedClub, setSelectedClub] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [galleryEvent, setGalleryEvent] = useState(null);
  const [expandedPhotoIndex, setExpandedPhotoIndex] = useState(null);
  const [memberDetails, setMemberDetails] = useState(null);
  const { addToast } = useToast();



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
    const catMatch = club.categories?.some(c => c.toLowerCase().includes(search));
    return nameMatch || catMatch;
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

    // Detailed Profile View
    return (
      <div className="host-dashboard">
        <button
          onClick={() => setSelectedClub(null)}
          style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-secondary)', marginBottom: '24px', transition: 'color 0.2s', background: 'transparent', border: 'none', cursor: 'pointer', padding: 0 }}
          onMouseOver={e => e.currentTarget.style.color = 'var(--text-primary)'}
          onMouseOut={e => e.currentTarget.style.color = 'var(--text-secondary)'}
        >
          <ArrowLeft size={18} />
          Back to Directory
        </button>

        <StudentPageHeader
          title={selectedClub.name}
          subtitle={selectedClub.categories?.join(', ') || 'No categories'}
        />

        <div className="student-clubs__detail-grid">

          {/* Left Column */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '32px', minWidth: 0 }}>
            {/* Team Hierarchy */}
              <section className="student-clubs__hierarchy-card" style={{ background: 'var(--surface)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '24px', letterSpacing: '-0.5px' }}>Club Team Hierarchy</h2>
                <div className="hierarchy-tree">
                  <div className="hierarchy-levels" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%', overflowX: 'auto', paddingBottom: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'center', width: '100%' }}>
                      <div className="hierarchy-tree__content" onClick={() => setMemberDetails({ _id: selectedClub.hostId?._id, name: selectedClub.hostId?.name || 'President', role: 'President', isHost: true, photo: selectedClub.hostId?.profilePic ? `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}${selectedClub.hostId.profilePic}` : null })} style={{ display: 'flex', alignItems: 'center', gap: '12px', textAlign: 'left', minWidth: '180px', cursor: 'pointer' }}>
                        {selectedClub.hostId?.profilePic ? (
                        <img src={`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}${selectedClub.hostId.profilePic}`} alt="President" style={{ width: '40px', height: '40px', borderRadius: 'var(--radius-md)', objectFit: 'cover' }} />
                        ) : (
                            <div style={{ width: '40px', height: '40px', borderRadius: 'var(--radius-md)', background: 'var(--primary)', color: 'var(--primary-text)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>
                              {(selectedClub.hostId?.name || 'P')[0].toUpperCase()}
                            </div>
                      )}
                            <div>
                              <div style={{ fontWeight: 'bold', fontSize: '14px' }}>{selectedClub.hostId?.name || 'President'}</div>
                              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>President</div>
                            </div>
                          </div>
                  </div>
                      {getMembersByLevel().map((levelMembers, idx) => (
                        <div key={idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
                          <div style={{ width: '2px', height: '24px', background: 'var(--border)' }}></div>

                          <div style={{ display: 'flex', position: 'relative', paddingTop: levelMembers.length > 1 ? '16px' : '0', justifyContent: 'center', width: '100%' }}>
                            {levelMembers.length > 1 && (
                              <div style={{ position: 'absolute', top: 0, left: '50%', width: `calc(100% - ${100 / levelMembers.length}%)`, transform: 'translateX(-50%)', height: '2px', background: 'var(--border)' }}></div>
                            )}

                            {levelMembers.map((member, mIdx) => (
                              <div key={member._id} style={{ flex: 1, position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '0 8px', minWidth: '160px', maxWidth: '240px' }}>
                                {levelMembers.length > 1 && (
                                  <div style={{ position: 'absolute', top: 0, width: '2px', height: '16px', background: 'var(--border)' }}></div>
                                )}
                                <div className="hierarchy-tree__content" style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: '10px', textAlign: 'left', width: '100%', cursor: 'pointer' }} onClick={() => setMemberDetails({ ...member, photo: member.photoUrl ? `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}${member.photoUrl}` : null })}>
                                  {member.photoUrl ? (
                                <img src={`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}${member.photoUrl}`} alt={member.name} style={{ width: '32px', height: '32px', borderRadius: 'var(--radius-sm)', objectFit: 'cover' }} />
                                  ) : (
                                      <div style={{ width: '32px', height: '32px', borderRadius: 'var(--radius-sm)', background: 'var(--gold-soft)', color: 'var(--gold)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', flexShrink: 0 }}>
                                        {member.name[0].toUpperCase()}
                                      </div>
                              )}
                                      <div style={{ overflow: 'hidden' }}>
                                        <div style={{ fontWeight: 'bold', fontSize: '13px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{member.name}</div>
                                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{member.role}</div>
                                      </div>
                                    </div>
                          </div>
                        ))}
                              </div>
                    </div>
                  ))}
                        </div>
              </div>
                  </section>

                  {/* Past Events Showcase */}
                    <section style={{ background: 'var(--surface)', padding: 'var(--space-xl)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
                      <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '24px', letterSpacing: '-0.5px' }}>Past Events Showcase</h2>
                      {pastEvents.length > 0 ? (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 'var(--space-md)' }}>
                          {pastEvents.map(evt => (
                            <div
                              key={evt.id}
                              style={{ position: 'relative', height: '140px', background: 'var(--bg-tertiary)', borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--border)', cursor: 'pointer' }}
                              onClick={() => setGalleryEvent(evt)}
                            >
                              {(evt.thumbnailUrl || (evt.images && evt.images.length > 0)) ? (
                                <>
                                  <img src={`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}${evt.thumbnailUrl || evt.images[0]}`} alt={evt.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                  <div style={{ position: 'absolute', inset: 0, background: 'var(--overlay)', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', padding: 'var(--space-sm)' }}>
                                    <span style={{ fontSize: 'var(--font-xs)', fontWeight: 600, color: 'var(--heading)' }}>{evt.title}</span>
                                    <span style={{ fontSize: '10px', color: 'var(--text)' }}>{evt.images ? evt.images.length : 0} Photos</span>
                                  </div>
                                </>
                              ) : (
                                <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-tertiary)' }}>
                                  <ImageIcon size={24} strokeWidth={1.5} style={{ marginBottom: '8px' }} />
                                  <span style={{ fontSize: 'var(--font-xs)', fontWeight: 600 }}>{evt.title}</span>
                                  <span style={{ fontSize: '10px' }}>No photos</span>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                          No past events to showcase.
                        </div>
                      )}
                    </section>
                </div>

                {/* Right Column */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
                  {/* About Us & Mission */}
                    <section style={{ background: 'var(--surface)', padding: 'var(--space-xl)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
                      <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '24px', letterSpacing: '-0.5px' }}>About {selectedClub.name}</h2>
                        <p style={{ fontSize: '15px', color: 'var(--text-secondary)', lineHeight: 1.7, marginBottom: '24px' }}>
                          {selectedClub.description || 'No description available for this club.'}
                        </p>
                        {selectedClub.categories && selectedClub.categories.length > 0 && (
                            <span style={{ fontFamily: 'var(--font-label)', fontSize: '10.5px', fontWeight: 500, letterSpacing: '0.08em', textTransform: 'uppercase', padding: '5px 12px', borderRadius: 'var(--radius-full)', background: 'var(--gold-soft)', border: '1px solid var(--line)', color: 'var(--gold)' }}>
                              {selectedClub.categories[0]}
                            </span>
              )}
                          </section>

            {/* Connect Contacts */}
                          <section style={{ background: 'var(--surface)', padding: 'var(--space-xl)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
                            <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '24px', letterSpacing: '-0.5px' }}>Connect Contacts</h2>
                            <div style={{ display: 'flex', gap: '16px' }}>
                              {(selectedClub.hostId?.settings?.presidentEmail || selectedClub.hostId?.email || selectedClub.name) && (
                                <a href={`mailto:${selectedClub.hostId?.settings?.presidentEmail || selectedClub.hostId?.email || 'contact@' + selectedClub.name.replace(/\s+/g, '').toLowerCase() + '.edu'}`} target="_blank" rel="noopener noreferrer" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '12px 16px', background: 'var(--bg-tertiary)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', color: 'var(--text-secondary)', fontSize: '13px', fontWeight: 500, transition: 'all 0.2s', textDecoration: 'none' }} onMouseOver={e => { e.currentTarget.style.borderColor = 'var(--text-primary)'; e.currentTarget.style.color = 'var(--text-primary)'; e.currentTarget.style.background = 'var(--surface-2)'; }} onMouseOut={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-secondary)'; e.currentTarget.style.background = 'var(--bg-tertiary)'; }}>
                                  <Mail size={16} /> Email
                                </a>
                              )}
                              {(selectedClub.hostId?.contactNumber || selectedClub.contactNumber) && (
                                <a href={`tel:${selectedClub.hostId?.contactNumber || selectedClub.contactNumber}`} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '12px 16px', background: 'var(--bg-tertiary)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', color: 'var(--text-secondary)', fontSize: '13px', fontWeight: 500, transition: 'all 0.2s', textDecoration: 'none' }} onMouseOver={e => { e.currentTarget.style.borderColor = 'var(--text-primary)'; e.currentTarget.style.color = 'var(--text-primary)'; e.currentTarget.style.background = 'var(--surface-2)'; }} onMouseOut={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-secondary)'; e.currentTarget.style.background = 'var(--bg-tertiary)'; }}>
                                  <Phone size={16} /> Phone
                                </a>
                              )}
                              {(selectedClub.hostId?.settings?.instagramUrl || selectedClub.instagram) && (
                                <a href={selectedClub.hostId?.settings?.instagramUrl?.startsWith('http') ? selectedClub.hostId?.settings?.instagramUrl : `https://instagram.com/${(selectedClub.hostId?.settings?.instagramUrl || selectedClub.instagram)?.replace('@', '')}`} target="_blank" rel="noopener noreferrer" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '12px 16px', background: 'var(--bg-tertiary)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', color: 'var(--text-secondary)', fontSize: '13px', fontWeight: 500, transition: 'all 0.2s', textDecoration: 'none' }} onMouseOver={e => { e.currentTarget.style.borderColor = 'var(--text-primary)'; e.currentTarget.style.color = 'var(--text-primary)'; e.currentTarget.style.background = 'var(--surface-2)'; }} onMouseOut={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-secondary)'; e.currentTarget.style.background = 'var(--bg-tertiary)'; }}>
                                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
                                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
                                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                                    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
                                  </svg> Instagram
                                </a>
                              )}
                            </div>
                          </section>
                        </div>
                      </div>

                      {/* Gallery Modal */}
                      <HostModal
                        isOpen={!!galleryEvent}
                        onClose={() => { setGalleryEvent(null); setExpandedPhotoIndex(null); }}
                        title={galleryEvent?.title}
                      >
                        {galleryEvent && (
                          <div className="arc-gallery-wrapper">
                            {expandedPhotoIndex !== null ? (
                              <div className="arc-gallery-expanded" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 20px', position: 'relative', height: '100%' }}>
                                <div style={{ position: 'relative', display: 'inline-block' }}>
                                  <img src={`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}${galleryEvent.images[expandedPhotoIndex]}`} alt="Expanded view" className="arc-gallery-expanded-img" style={{ maxHeight: '80vh', maxWidth: '100%', display: 'block', objectFit: 'contain' }} />

                                  {/* Left Arrow */}
                                    <button className="arc-gallery-nav-btn" onClick={(e) => { e.stopPropagation(); setExpandedPhotoIndex(prev => prev > 0 ? prev - 1 : galleryEvent.images.length - 1); }} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', background: 'var(--surface)', border: '1px solid var(--line)', color: 'var(--heading)', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 'var(--radius-full)', cursor: 'pointer', zIndex: 20 }}>
                                      <ChevronLeft size={16} strokeWidth={2.5} />
                                    </button>

                                    {/* Right Arrow */}
                                      <button className="arc-gallery-nav-btn" onClick={(e) => { e.stopPropagation(); setExpandedPhotoIndex(prev => prev < galleryEvent.images.length - 1 ? prev + 1 : 0); }} style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'var(--surface)', border: '1px solid var(--line)', color: 'var(--heading)', width: '32px', height: '32px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 'var(--radius-full)', cursor: 'pointer', zIndex: 20 }}>
                                        <ChevronRight size={16} strokeWidth={2.5} />
                                      </button>

                                      {/* Close Cross */}
                                      <button className="arc-gallery-close-btn" onClick={() => setExpandedPhotoIndex(null)} style={{ position: 'absolute', top: '12px', right: '12px', background: 'transparent', border: 'none', color: 'var(--heading)', cursor: 'pointer', zIndex: 30, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        <X size={24} strokeWidth={2.5} />
                                      </button>
                                    </div>
                                </div>
                                ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
                                  {(galleryEvent.images?.length > 0) ? (
                                    <div className="arc-gallery" style={{ flex: 1, minHeight: '300px' }}>
                                      {(galleryEvent.images || []).filter(Boolean).map((img, idx, arr) => {
                                        const total = arr.length;
                                        const middle = (total - 1) / 2;
                                        const offset = idx - middle;
                                        const rotation = offset * 15;
                                        const translationY = Math.abs(offset) * 15;

                                        return (
                                          <img
                                            key={idx}
                                            src={`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}${img}`}
                                            alt={`Event photo ${idx + 1}`}
                                            className="arc-gallery__item"
                                            style={{
                                              '--rot': `${rotation}deg`,
                                              '--transY': `${translationY}px`,
                                              zIndex: total - Math.abs(offset)
                                            }}
                                            onClick={() => setExpandedPhotoIndex(idx)}
                                          />
                                        );
                                      })}
                                    </div>
                                  ) : (
                                    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-tertiary)', minHeight: '200px' }}>
                                      No photos uploaded yet.
                                    </div>
                                  )}
                                </div>
              )}
                              </div>
                            )}
                          </HostModal>

        {/* Member Details Modal */}
                        <HostModal
                          isOpen={!!memberDetails}
                          onClose={() => setMemberDetails(null)}
                          title="Member Details"
                        >
                          {memberDetails && (
                            <div className="host-club-profile__member-detail-modal" style={{ position: 'relative' }}>
                              <div className="host-club-profile__member-avatar" style={{ width: '100px', height: '100px', margin: '0 auto var(--space-md)' }}>
                                {memberDetails.photo ? (
                                  <img src={memberDetails.photo} alt={memberDetails.name} className="host-club-profile__member-photo" />
                                ) : (
                                  <span className="host-club-profile__member-initials" style={{ fontSize: 'var(--font-3xl)' }}>
                                    {memberDetails.initials || memberDetails.name.split(' ').map(n => n[0]).join('')}
                                  </span>
                                )}
                              </div>
                              <h3 className="host-club-profile__member-name" style={{ textAlign: 'center', fontSize: 'var(--font-lg)' }}>{memberDetails.name}</h3>
                              <span className="host-club-profile__role-tag" style={{ display: 'block', width: 'fit-content', margin: '0 auto var(--space-lg)' }}>{memberDetails.role}</span>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', background: 'var(--bg-tertiary)', padding: '16px', borderRadius: 'var(--radius-md)', marginTop: '16px', border: '1px solid var(--border)' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: 'var(--text-secondary)', fontSize: '14px' }}>
                                    <Mail size={16} />
                                    <span>{memberDetails.email ? memberDetails.email : (memberDetails.isHost ? (selectedClub.hostId?.name ? `${selectedClub.hostId.name.split(' ')[0].toLowerCase()}@clubora.com` : 'president@clubora.com') : `${memberDetails.name.split(' ')[0].toLowerCase()}.${memberDetails.name.split(' ')[1] ? memberDetails.name.split(' ')[1].charAt(0).toLowerCase() : ''}@eventx.edu`)}</span>
                                  </div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: 'var(--text-secondary)', fontSize: '14px' }}>
                                    <Phone size={16} />
                                    <span>{memberDetails.contactNumber || 'No contact number provided'}</span>
                                  </div>
                                </div>
                              </div>
          )}
                            </HostModal>
      </div>
                        );
  }

                        // Directory View
                        return (
                        <div className="host-dashboard" style={{ position: 'relative', overflow: 'hidden', minHeight: '100vh' }}>


                          <StudentPageHeader
                            title={<>Campus <em>Clubs</em> Directory</>}
                            subtitle="Discover student-run clubs, browse their profiles, and find your community."
                          />

                          <div style={{ marginBottom: '40px', position: 'relative', maxWidth: '480px' }}>
                            <Search size={20} style={{ position: 'absolute', left: '20px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
                            <input
                              type="text"
                              placeholder="Search clubs by name or category..."
                              value={searchQuery}
                              onChange={(e) => setSearchQuery(e.target.value)}
                              style={{
            width: '100%', padding: '14px 20px 14px 52px', background: 'var(--surface)',
                                border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', color: 'var(--text-primary)',
                                fontSize: '14px', outline: 'none', transition: 'all 0.2s'
                              }}
                              onFocus={e => { e.target.style.borderColor = 'var(--gold)'; e.target.style.background = 'var(--surface-2)'; }}
                              onBlur={e => { e.target.style.borderColor = 'var(--border)'; e.target.style.background = 'var(--surface)'; }}
                            />
                          </div>

                          {loading ? (
                            <div style={{ display: 'flex', justifyContent: 'center', padding: '48px' }}>
                              <LatticeLoader status="working" label="Loading clubs" pattern="orbit" grid={3} shape="round" cellSize={6} gap={2} fontSize={14} step={90} idleOpacity={0.15} showTimer color="var(--gold)" />
                            </div>
                          ) : filteredClubs.length === 0 ? (
                            <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>No clubs found.</div>
                          ) : (
                            <div className="host-dashboard__events-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 310px), 1fr))', gap: '24px' }}>
                              {filteredClubs.map((club, idx) => (
                                <div
                                  key={club._id}
                                  className="club-glass-card hover-lift"
                                  style={{ animation: `fadeInUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) ${idx * 0.1}s forwards`, opacity: 0, transform: 'translateY(20px)' }}
                                  onClick={() => setSelectedClub(club)}
                                >
                                  {/* Header Area */}
                                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', padding: '24px', borderBottom: '1px solid var(--line)' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                      <div className="club-avatar-glow">
                                        {club.name ? club.name.substring(0, 2).toUpperCase() : 'CL'}
                                      </div>
                                      <div>
                                        <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '6px', lineHeight: 1.2 }}>{club.name}</h3>
                                        {club.categories && club.categories.length > 0 && (
                                          <span className="club-category-badge">
                                            {club.categories[0]}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  </div>

                                  {/* Stats Row */}
                                    <div style={{ padding: '20px 24px', display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', background: 'var(--surface)' }}>
                                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                        <span style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Members</span>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-primary)', fontSize: '15px', fontWeight: 700 }}>
                                          <Users size={16} style={{ color: 'var(--text-tertiary)' }} />
                                          {club.memberCount || 0}
                                        </div>
                                      </div>
                                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                        <span style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Active Events</span>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-primary)', fontSize: '15px', fontWeight: 700 }}>
                                          <Calendar size={16} style={{ color: 'var(--text-tertiary)' }} />
                                          {club.eventsHosted || 0}
                                        </div>
                                      </div>
                                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                        <span style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Est.</span>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-primary)', fontSize: '15px', fontWeight: 700 }}>
                                          {club.establishedYear || new Date().getFullYear()}
                                        </div>
                                      </div>
                                    </div>

                                    {/* Footer */}
                                      <div style={{ padding: '14px 24px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', background: 'var(--bg-secondary)' }}>
                                        <span className="club-view-btn">
                                          View Profile <ChevronRight size={16} className="club-view-btn-icon" />
                                        </span>
                                      </div>
                                    </div>
          ))}
                                  </div>
      )}

                                  <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .hover-lift {
          transition: all 0.25s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .hover-lift:hover {
          transform: translateY(-4px);
        }

        .club-glass-card {
          display: flex;
          flex-direction: column;
          cursor: pointer;
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: var(--radius-lg);
          overflow: hidden;
          box-shadow: none;
        }
        
        .club-glass-card:hover {
          background: var(--surface);
          border-color: var(--gold);
          box-shadow: none;
        }

        .club-avatar-glow {
          width: 52px;
          height: 52px;
          border-radius: var(--radius-md);
          background: var(--gold-soft);
          border: 1px solid var(--line);
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: var(--font-heading);
          font-size: 1.25rem;
          font-weight: 600;
          color: var(--gold);
          box-shadow: none;
          flex-shrink: 0;
        }

        .club-category-badge {
          font-family: var(--font-label);
          font-size: 10px;
          font-weight: 500;
          padding: 4px 10px;
          border-radius: var(--radius-full);
          background: var(--gold-soft);
          color: var(--gold);
          border: 1px solid var(--line);
          text-transform: uppercase;
          letter-spacing: 0.08em;
          display: inline-block;
        }

        .club-view-btn {
          font-family: var(--font-label);
          font-size: 11px;
          font-weight: 500;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          color: var(--gold);
          display: flex;
          align-items: center;
          gap: 6px;
          transition: color 220ms ease;
        }
        
        .club-glass-card:hover .club-view-btn {
          color: var(--heading);
          text-shadow: none;
        }
        
        .club-view-btn-icon {
          transition: transform 0.2s;
        }
        
        .club-glass-card:hover .club-view-btn-icon {
          transform: translateX(4px);
        }
      `}</style>
                                </div>
                              );
}

                              export default StudentClubs;
