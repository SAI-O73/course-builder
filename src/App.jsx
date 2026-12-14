import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { BrowserRouter, NavLink, Outlet, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Toaster, toast } from 'react-hot-toast'
import { useForm } from 'react-hook-form'
import { getCourseMedia, saveCourseMedia } from './services/mediaStorage'
import {
  BarChart3, Bell, BookOpen, Boxes, ChevronDown, ChevronLeft, ChevronRight,
  ChevronUp, CircleHelp, ClipboardCheck, Clock3, Copy, Edit3, ExternalLink,
  FileText, FolderKanban, GripVertical, LayoutDashboard, Menu, MoreHorizontal,
  Plus, Search, Settings, Trash2, Users, X, Video, UploadCloud, Eye,
  GraduationCap, BriefcaseBusiness, Building2, Award, MapPin, CheckCircle2,
  Grid2X2, List, ArrowLeft, ArrowRight, Save, Send
} from 'lucide-react'
import './App.css'

const seedCourses = [
  {
    id: '1', title: 'Full Stack Web Development', code: 'FL-001', type: 'Online',
    category: 'Development', status: 'Published', duration: '16 weeks',
    description: 'Build production-ready web applications using modern frontend and backend technologies.',
    tags: ['React', 'Node.js', 'MongoDB'], startDate: '2026-01-15',
    thumbnail: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=900&q=80',
    createdAt: '2026-11-28', updatedAt: '2026-12-10',
    modules: [{ id: 'm1', title: 'Frontend Foundations', units: [{ id: 'u1', title: 'React Essentials', lessons: [
      { id: 'l1', title: 'Introduction to React', type: 'Video', duration: '24 min', materials: ['React overview.pdf'] },
      { id: 'l2', title: 'Components and Props', type: 'Video', duration: '32 min', materials: [] }
    ] }] }],
  },
  {
    id: '2', title: 'Data Analytics with Python', code: 'FL-002', type: 'Hybrid',
    category: 'Data Science', status: 'Published', duration: '12 weeks',
    description: 'Turn raw data into clear insights through Python, statistics and data visualisation.',
    tags: ['Python', 'Pandas', 'Tableau'], startDate: '2026-02-02',
    thumbnail: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=900&q=80',
    createdAt: '2026-11-18', updatedAt: '2026-12-08',
    modules: [{ id: 'm2', title: 'Data Foundations', units: [{ id: 'u2', title: 'Python for Data', lessons: [
      { id: 'l3', title: 'Working with Pandas', type: 'Video', duration: '41 min', materials: ['Pandas cheat sheet.pdf'] }
    ] }] }],
  },
  {
    id: '3', title: 'UI/UX Design Fundamentals', code: 'FL-003', type: 'Offline',
    category: 'Design', status: 'Draft', duration: '8 weeks',
    description: 'Learn user research, interface design and prototyping for digital products.',
    tags: ['Figma', 'UX Research', 'Prototyping'], startDate: '2026-03-10',
    thumbnail: 'https://images.unsplash.com/photo-1559028012-481c04fa702d?auto=format&fit=crop&w=900&q=80',
    createdAt: '2026-12-04', updatedAt: '2026-12-12',
    modules: [{ id: 'm3', title: 'Design Process', units: [{ id: 'u3', title: 'Research', lessons: [
      { id: 'l4', title: 'User Interviews', type: 'Text', duration: '18 min', materials: [] }
    ] }] }],
  },
  {
    id: '4', title: 'Artificial Intelligence Essentials', code: 'FL-004', type: 'Online',
    category: 'AI & ML', status: 'Draft', duration: '10 weeks',
    description: 'Understand AI concepts, machine learning workflows and responsible implementation.',
    tags: ['Machine Learning', 'AI', 'Python'], startDate: '2026-04-01',
    thumbnail: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=900&q=80',
    createdAt: '2026-12-09', updatedAt: '2026-12-13',
    modules: [],
  },
]

const CourseContext = createContext(null)
function useCourses() { return useContext(CourseContext) }

function usePersistentState(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key)
      return saved === null ? initialValue : JSON.parse(saved)
    } catch (error) {
      console.error(`Unable to load ${key}`, error)
      toast.error('Saved data could not be loaded from this browser')
      return initialValue
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch (error) {
      console.error(`Unable to save ${key}`, error)
      toast.error('Changes could not be saved in this browser')
    }
  }, [key, value])
  return [value, setValue]
}

const DEFAULT_WORKSPACE_SETTINGS = {
  organizationName: 'Course Builder',
  supportEmail: 'support@coursebuilder.com',
  timezone: 'Asia/Kolkata',
  defaultCategory: 'Development',
  requireCurriculumReview: true,
  allowPublicPreviews: true,
}

function getInitials(name) {
  if (!name?.trim()) return 'U'
  return name.trim().split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase()
}

function courseStats(courses) {
  const lessons = courses.reduce((n, c) => n + (c.modules?.reduce((a, m) => a + m.units.reduce((b, u) => b + u.lessons.length, 0), 0) || 0), 0)
  const materials = courses.reduce((n, c) => n + (c.modules?.reduce((a, m) => a + m.units.reduce((b, u) => b + u.lessons.reduce((d, l) => d + (l.materials?.length || 0), 0), 0), 0) || 0), 0)
  return {
    total: courses.length,
    published: courses.filter(c => c.status === 'Published').length,
    drafts: courses.filter(c => c.status === 'Draft').length,
    lessons,
    videos: courses.reduce((n, c) => n + (c.modules?.reduce((a, m) => a + m.units.reduce((b, u) => b + u.lessons.filter(l => l.type === 'Video').length, 0), 0) || 0), 0),
    materials,
  }
}

function App() {
  const [courses, setCourses] = useState(() => {
    try {
      const saved = localStorage.getItem('course-builder-courses') || localStorage.getItem('flippedlearn-courses')
      return JSON.parse(saved) || seedCourses
    } catch { return seedCourses }
  })
  useEffect(() => localStorage.setItem('course-builder-courses', JSON.stringify(courses)), [courses])
  const value = useMemo(() => ({ courses, setCourses }), [courses])

  return (
    <CourseContext.Provider value={value}>
      <BrowserRouter>
        <Toaster position="top-right" toastOptions={{ duration: 2600, style: { borderRadius: 10, border: '1px solid #e5e7eb' } }} />
        <Routes>
          <Route path="/" element={<Shell />}>
            <Route index element={<Dashboard />} />
            <Route path="courses" element={<Courses />} />
            <Route path="courses/create" element={<CourseBuilder />} />
            <Route path="courses/:id/edit" element={<CourseBuilder />} />
            <Route path="courses/:id/curriculum" element={<Curriculum />} />
            <Route path="courses/:id/preview" element={<CoursePreview />} />
            <Route path="courses/:id/learn" element={<CoursePlayer />} />
            <Route path="categories" element={<GenericPage title="Categories" subtitle="Organise courses into discoverable learning areas" type="categories" />} />
            <Route path="curriculum" element={<GenericPage title="Curriculum" subtitle="Manage reusable curriculum structures" type="curriculum" />} />
            <Route path="assessments" element={<Assessments />} />
            <Route path="skills" element={<SkillsMapping />} />
            <Route path="programs" element={<ProgramsPage />} />
            <Route path="internships" element={<WorkPage type="internship" />} />
            <Route path="apprenticeships" element={<WorkPage type="apprenticeship" />} />
            <Route path="settings" element={<SettingsPage />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </CourseContext.Provider>
  )
}

const navItems = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/courses', label: 'All Courses', icon: BookOpen },
  { path: '/courses/create', label: 'Create Course', icon: Plus },
  { path: '/categories', label: 'Categories', icon: Boxes },
  { path: '/curriculum', label: 'Curriculum', icon: FolderKanban },
  { path: '/assessments', label: 'Assessments', icon: ClipboardCheck },
  { path: '/skills', label: 'Skills Mapping', icon: BarChart3 },
  { path: '/programs', label: 'Programs', icon: GraduationCap },
  { path: '/internships', label: 'Internships', icon: BriefcaseBusiness },
  { path: '/apprenticeships', label: 'Apprenticeships', icon: Building2 },
]

function Shell() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [profile, setProfile] = useState(() => {
    try { return JSON.parse(localStorage.getItem('course-builder-profile')) || {} } catch { return {} }
  })
  const location = useLocation()
  const navigate = useNavigate()
  useEffect(() => {
    const refreshProfile = () => {
      try { setProfile(JSON.parse(localStorage.getItem('course-builder-profile')) || {}) } catch { setProfile({}) }
    }
    window.addEventListener('course-builder-profile-updated', refreshProfile)
    return () => window.removeEventListener('course-builder-profile-updated', refreshProfile)
  }, [])
  const title = location.pathname === '/' ? 'Dashboard'
    : location.pathname === '/profile' ? 'Profile'
    : navItems.find(i => i.path !== '/' && location.pathname.startsWith(i.path))?.label || 'Course Builder'
  return (
    <div className="app-shell">
      {mobileOpen && <button className="mobile-backdrop" onClick={() => setMobileOpen(false)} aria-label="Close navigation"/>}
      <div className="main-area">
        <header className="topbar">
          <button className="icon-button mobile-menu" onClick={() => setMobileOpen(true)}><Menu size={20}/></button>
          <NavLink className="brand" to="/" onClick={() => setMobileOpen(false)}>
            <div className="brand-mark">C</div>
            <div className="brand-text"><strong>CourseBuilder</strong><span>Empower. Educate. Employ.</span></div>
          </NavLink>
          <nav className={`top-nav ${mobileOpen ? 'mobile-open' : ''}`}>
            <NavLink to="/courses" className={({ isActive }) => isActive ? 'active' : ''} onClick={() => setMobileOpen(false)}>Courses</NavLink>
            <NavLink to="/curriculum" className={({ isActive }) => isActive ? 'active' : ''} onClick={() => setMobileOpen(false)}>Curriculum</NavLink>
            <NavLink to="/programs" className={({ isActive }) => isActive ? 'active' : ''} onClick={() => setMobileOpen(false)}>Programs</NavLink>
            <NavLink to="/assessments" className={({ isActive }) => isActive ? 'active' : ''} onClick={() => setMobileOpen(false)}>Assessments</NavLink>
            <NavLink to="/skills" className={({ isActive }) => isActive ? 'active' : ''} onClick={() => setMobileOpen(false)}>Skills</NavLink>
            <NavLink to="/settings" className={({ isActive }) => isActive ? 'active' : ''} onClick={() => setMobileOpen(false)}>Settings</NavLink>
          </nav>
          <div className="topbar-actions">
            <div className="profile-wrap">
              <button className="profile-button" onClick={() => setProfileOpen(v => !v)}>
                <span className="avatar">{getInitials(profile.name)}</span><span className="profile-name"><strong>{profile.name || 'Your profile'}</strong><small>{profile.role || 'Account'}</small></span><ChevronDown size={15}/>
              </button>
              {profileOpen && <motion.div className="profile-menu" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
                <button onClick={() => { setProfileOpen(false); navigate('/profile') }}><Users size={16}/> Profile settings</button>
                <button onClick={() => toast.success('You have been signed out')}><ArrowLeft size={16}/> Logout</button>
              </motion.div>}
            </div>
          </div>
        </header>
        <main className="content">
          <AnimatePresence mode="wait">
            <motion.div key={location.pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} transition={{ duration: 0.18 }}>
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  )
}

function Dashboard() {
  const { courses } = useCourses()
  const navigate = useNavigate()
  const stats = courseStats(courses)
  const cards = [
    { label: 'Total Courses', value: stats.total, icon: BookOpen, tone: 'violet', change: '+2 this month' },
    { label: 'Published Courses', value: stats.published, icon: CheckCircle2, tone: 'green', change: 'Live courses' },
    { label: 'Draft Courses', value: stats.drafts, icon: Edit3, tone: 'amber', change: 'Needs review' },
    { label: 'Total Lessons', value: stats.lessons, icon: ClipboardCheck, tone: 'blue', change: 'Across curriculum' },
    { label: 'Learning Videos', value: stats.videos, icon: Video, tone: 'rose', change: 'Video content' },
    { label: 'Course Materials', value: stats.materials, icon: FileText, tone: 'cyan', change: 'Downloads' },
  ]
  const recent = [...courses].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 4)
  return (
    <div className="page dashboard-page">
      <div className="dashboard-welcome">
        <div><p className="eyebrow">Monday, 14 December</p><h2>Good morning</h2><p>Here is what is happening across your learning platform.</p></div>
        <button className="primary-button" onClick={() => navigate('/courses/create')}><Plus size={17}/> Quick create course</button>
      </div>
      <div className="stat-grid">
        {cards.map(({ label, value, icon: Icon, tone, change }) => (
          <motion.article className="stat-card" key={label} whileHover={{ y: -3 }}>
            <div className={`stat-icon ${tone}`}><Icon size={19}/></div>
            <div className="stat-copy"><span>{label}</span><strong>{value}</strong><small>{change}</small></div>
          </motion.article>
        ))}
      </div>
      <div className="dashboard-grid">
        <section className="panel recent-panel">
          <div className="panel-header"><div><h3>Recently updated</h3><p>Latest course changes</p></div><button className="text-button" onClick={() => navigate('/courses')}>View all</button></div>
          <div className="recent-list">
            {recent.map(course => (
              <button key={course.id} onClick={() => navigate(`/courses/${course.id}/edit`)}>
                <img src={course.thumbnail} alt="" onError={e => { e.currentTarget.src = 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=300&q=75' }}/>
                <span><strong>{course.title}</strong><small>{course.category} · {course.updatedAt}</small></span>
                <ChevronRight size={16}/>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}

function Courses() {
  const { courses, setCourses } = useCourses()
  const navigate = useNavigate()
  const [view, setView] = useState('grid')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [status, setStatus] = useState('All')
  const [courseToDelete, setCourseToDelete] = useState(null)
  const filtered = courses.filter(c =>
    (!query || c.title.toLowerCase().includes(query.toLowerCase()) || c.code.toLowerCase().includes(query.toLowerCase())) &&
    (category === 'All' || c.category === category) && (status === 'All' || c.status === status)
  )
  const categories = ['All', ...new Set(courses.map(c => c.category))]
  function removeCourse(course) {
    setCourseToDelete(course)
  }
  function confirmCourseDeletion() {
    if (!courseToDelete) return
    setCourses(prev => prev.filter(c => c.id !== courseToDelete.id))
    setCourseToDelete(null)
    toast.success('Course deleted')
  }
  useEffect(() => {
    if (!courseToDelete) return
    function handleKeyDown(event) {
      if (event.key === 'Escape') setCourseToDelete(null)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [courseToDelete])
  function duplicateCourse(course) {
    const copy = { ...course, id: String(Date.now()), title: `${course.title} Copy`, code: `${course.code}-COPY`, status: 'Draft', createdAt: new Date().toISOString().slice(0, 10), updatedAt: new Date().toISOString().slice(0, 10) }
    setCourses(prev => [copy, ...prev])
    toast.success('Course duplicated')
  }
  return (
    <div className="page">
      <div className="page-toolbar">
        <div><h2>All Courses</h2><p>{courses.length} courses in your workspace</p></div>
        <button className="primary-button" onClick={() => navigate('/courses/create')}><Plus size={17}/> Create course</button>
      </div>
      <div className="filter-bar">
        <div className="table-search"><Search size={16}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search by title or code"/></div>
        <select value={category} onChange={e => setCategory(e.target.value)}>{categories.map(c => <option key={c}>{c}</option>)}</select>
        <select value={status} onChange={e => setStatus(e.target.value)}>{['All','Published','Draft'].map(s => <option key={s}>{s}</option>)}</select>
        <div className="view-toggle"><button className={view === 'grid' ? 'active' : ''} onClick={() => setView('grid')}><Grid2X2 size={16}/></button><button className={view === 'list' ? 'active' : ''} onClick={() => setView('list')}><List size={16}/></button></div>
      </div>
      {filtered.length === 0 ? (
        <div className="empty-state"><div><BookOpen size={28}/></div><h3>No courses found</h3><p>Try changing your search or create a new course.</p><button className="primary-button" onClick={() => navigate('/courses/create')}><Plus size={17}/> Create course</button></div>
      ) : view === 'grid' ? (
        <div className="course-grid">
          {filtered.map(course => (
            <motion.article className="course-card" key={course.id} whileHover={{ y: -4 }}>
              <div className="course-cover"><img src={course.thumbnail} alt="" onError={e => { e.currentTarget.src = 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80' }}/><span className={`status ${course.status.toLowerCase()}`}>{course.status}</span></div>
              <div className="course-card-body">
                <div className="course-code">{course.code} · {course.type}</div><h3>{course.title}</h3><p>{course.category}</p>
                <div className="course-meta"><span><Clock3 size={14}/>{course.duration}</span><span><BookOpen size={14}/>{course.modules?.length || 0} modules</span></div>
              </div>
              <div className="course-card-actions">
                <button onClick={() => navigate(`/courses/${course.id}/preview`)}><Eye size={15}/> Preview</button>
                <button onClick={() => navigate(`/courses/${course.id}/edit`)}><Edit3 size={15}/> Edit</button>
                <button aria-label="More actions" onClick={() => duplicateCourse(course)} title="Duplicate course"><Copy size={15}/></button>
                <button className="danger-icon" aria-label="Delete course" onClick={() => removeCourse(course)}><Trash2 size={15}/></button>
              </div>
            </motion.article>
          ))}
        </div>
      ) : (
        <div className="course-table-wrap"><table className="course-table"><thead><tr><th>Course</th><th>Category</th><th>Duration</th><th>Status</th><th>Updated</th><th></th></tr></thead><tbody>
          {filtered.map(course => <tr key={course.id}><td><div className="table-course"><img src={course.thumbnail} alt="" /><span><strong>{course.title}</strong><small>{course.code}</small></span></div></td><td>{course.category}</td><td>{course.duration}</td><td><span className={`status ${course.status.toLowerCase()}`}>{course.status}</span></td><td>{course.updatedAt}</td><td><div className="row-actions"><button onClick={() => navigate(`/courses/${course.id}/preview`)}><Eye size={15}/></button><button onClick={() => navigate(`/courses/${course.id}/edit`)}><Edit3 size={15}/></button><button onClick={() => removeCourse(course)}><Trash2 size={15}/></button></div></td></tr>)}
        </tbody></table></div>
      )}
      {courseToDelete && (
        <div className="confirm-overlay" onMouseDown={event => { if (event.target === event.currentTarget) setCourseToDelete(null) }}>
          <section className="confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="delete-course-title" aria-describedby="delete-course-description">
            <div className="confirm-icon"><Trash2 size={22}/></div>
            <h3 id="delete-course-title">Delete this course?</h3>
            <p id="delete-course-description">Are you sure you want to delete <strong>{courseToDelete.title}</strong>? This action cannot be undone.</p>
            <div className="confirm-actions">
              <button className="secondary-button" autoFocus onClick={() => setCourseToDelete(null)}>Cancel</button>
              <button className="danger-button" onClick={confirmCourseDeletion}>Delete course</button>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}

function CourseBuilder() {
  const { id } = useParams()
  const { courses, setCourses } = useCourses()
  const navigate = useNavigate()
  const existing = courses.find(c => c.id === id)
  const [workspaceSettings] = usePersistentState('course-builder-settings', DEFAULT_WORKSPACE_SETTINGS)
  const [step, setStep] = useState(1)
  const [thumbnailPreview, setThumbnailPreview] = useState(existing?.thumbnail || '')
  const [thumbnailName, setThumbnailName] = useState('')
  const [videoPreview, setVideoPreview] = useState('')
  const [videoName, setVideoName] = useState('')
  const [videoMediaId, setVideoMediaId] = useState(existing?.promoVideoMediaId || '')
  const [videoUrl, setVideoUrl] = useState(existing?.promoVideoUrl || '')
  const [videoSaving, setVideoSaving] = useState(false)
  const videoObjectUrl = useRef('')
  const { register, handleSubmit, formState: { errors }, getValues } = useForm({
    defaultValues: existing || { title: '', code: '', type: 'Online', category: workspaceSettings?.defaultCategory || 'Development', description: '', tags: '', duration: '', startDate: '' }
  })

  useEffect(() => () => {
    if (videoObjectUrl.current) URL.revokeObjectURL(videoObjectUrl.current)
  }, [])

  useEffect(() => {
    if (!existing?.promoVideoMediaId) return
    let active = true
    let loadedUrl = ''
    getCourseMedia(existing.promoVideoMediaId)
      .then(blob => {
        if (!blob) throw new Error('The saved promotional video is not available in this browser')
        loadedUrl = URL.createObjectURL(blob)
        if (active) {
          videoObjectUrl.current = loadedUrl
          setVideoPreview(loadedUrl)
          setVideoName(existing.promoVideoName || 'Saved promotional video')
        } else URL.revokeObjectURL(loadedUrl)
      })
      .catch(error => {
        console.error('Unable to load promotional video', error)
        if (active) toast.error(error instanceof Error ? error.message : 'Unable to load promotional video')
      })
    return () => {
      active = false
      if (loadedUrl) {
        URL.revokeObjectURL(loadedUrl)
        if (videoObjectUrl.current === loadedUrl) videoObjectUrl.current = ''
      }
    }
  }, [existing?.promoVideoMediaId, existing?.promoVideoName])

  function handleThumbnail(file) {
    if (!file) return
    if (!['image/jpeg','image/png','image/webp'].includes(file.type)) return toast.error('Use JPG, PNG or WebP')
    if (file.size > 5 * 1024 * 1024) return toast.error('Thumbnail must be under 5 MB')
    const reader = new FileReader()
    reader.onload = () => { setThumbnailPreview(reader.result); setThumbnailName(file.name) }
    reader.readAsDataURL(file)
  }
  async function handleVideo(file) {
    if (!file) return
    if (!file.type.startsWith('video/')) return toast.error('Please choose a video file')
    if (file.size > 100 * 1024 * 1024) return toast.error('Video must be under 100 MB')
    if (videoObjectUrl.current) URL.revokeObjectURL(videoObjectUrl.current)
    videoObjectUrl.current = URL.createObjectURL(file)
    setVideoPreview(videoObjectUrl.current)
    setVideoName(file.name)
    setVideoSaving(true)
    try {
      setVideoMediaId(await saveCourseMedia(file))
      toast.success('Video saved in this browser (not uploaded to cloud)')
    } catch (error) {
      console.error('Unable to save promotional video', error)
      toast.error(error instanceof Error ? error.message : 'Unable to save promotional video')
      setVideoPreview('')
      setVideoName('')
      setVideoMediaId('')
    } finally {
      setVideoSaving(false)
    }
  }
  function save(status) {
    if (videoSaving) {
      toast.error('Wait for the video to finish saving before continuing')
      return
    }
    function persistCourse(values) {
      const courseId = existing?.id || String(Date.now())
      const payload = {
        ...(existing || {}),
        ...values,
        id: courseId,
        title: values.title?.trim() || (status === 'Draft' ? 'Untitled course' : ''),
        code: values.code?.trim() || (status === 'Draft' ? `DRAFT-${courseId}` : ''),
        tags: typeof values.tags === 'string' ? values.tags.split(',').map(v => v.trim()).filter(Boolean) : values.tags,
        thumbnail: thumbnailPreview || 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=900&q=80',
        promoVideoMediaId: videoMediaId,
        promoVideoName: videoName,
        promoVideoUrl: videoUrl.trim(),
        status,
        createdAt: existing?.createdAt || new Date().toISOString().slice(0, 10),
        updatedAt: new Date().toISOString().slice(0, 10),
        modules: existing?.modules || [],
      }
      setCourses(prev => existing ? prev.map(c => c.id === existing.id ? payload : c) : [payload, ...prev])
      toast.success(status === 'Published' ? 'Course published successfully' : 'Draft saved successfully')
      navigate(status === 'Published' ? `/courses/${payload.id}/curriculum` : '/courses')
    }
    if (status === 'Draft') {
      persistCourse(getValues())
      return
    }
    handleSubmit(persistCourse)()
  }
  return (
    <div className="page builder-page">
      <div className="builder-header">
        <div><button className="back-button" onClick={() => navigate('/courses')}><ArrowLeft size={16}/> Back to courses</button><h2>{existing ? 'Edit course' : 'Create a new course'}</h2></div>
        <div className="builder-actions"><button className="secondary-button" onClick={() => save('Draft')}><Save size={16}/> Save draft</button><button className="primary-button" onClick={() => step < 3 ? setStep(step + 1) : save('Published')}>{step < 3 ? 'Continue' : 'Publish course'} {step < 3 ? <ArrowRight size={16}/> : <Send size={16}/>}</button></div>
      </div>
      <div className="stepper">
        {[['1','Basic information'],['2','Course media'],['3','Learning details']].map(([n,label]) => (
          <button key={n} className={step === Number(n) ? 'active' : step > Number(n) ? 'complete' : ''} onClick={() => setStep(Number(n))}>
            <span>{step > Number(n) ? <CheckCircle2 size={15}/> : n}</span><div><small>Step {n}</small><strong>{label}</strong></div>
          </button>
        ))}
      </div>
      <form className="builder-form" onSubmit={e => e.preventDefault()}>
        {step === 1 && (
          <motion.section className="form-card" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }}>
            <div className="form-section-heading"><div><h3>Basic information</h3><p>Define the core details learners will use to discover this course.</p></div><span><CircleHelp size={15}/> Required fields *</span></div>
            <div className="form-grid">
              <label className="field span-2"><span>Course title *</span><input {...register('title', { required: 'Course title is required', minLength: { value: 4, message: 'Use at least 4 characters' } })} placeholder="e.g. Full Stack Web Development"/>{errors.title && <small className="error">{errors.title.message}</small>}</label>
              <label className="field"><span>Course code *</span><input {...register('code', { required: 'Course code is required' })} placeholder="FL-001"/>{errors.code && <small className="error">{errors.code.message}</small>}</label>
              <label className="field"><span>Course type *</span><select {...register('type')}><option>Online</option><option>Offline</option><option>Hybrid</option><option>Internship</option></select></label>
              <label className="field"><span>Category *</span><select {...register('category')}><option>Development</option><option>Design</option><option>Data Science</option><option>AI & ML</option><option>Business</option></select></label>
              <label className="field"><span>Course duration *</span><input {...register('duration', { required: 'Duration is required' })} placeholder="e.g. 12 weeks"/>{errors.duration && <small className="error">{errors.duration.message}</small>}</label>
              <label className="field span-2"><span>Course description *</span><textarea {...register('description', { required: 'Description is required', minLength: { value: 20, message: 'Use at least 20 characters' } })} rows="5" placeholder="Describe what learners will achieve..."/>{errors.description && <small className="error">{errors.description.message}</small>}</label>
              <label className="field span-2"><span>Course tags</span><input {...register('tags')} defaultValue={Array.isArray(existing?.tags) ? existing.tags.join(', ') : existing?.tags || ''} placeholder="React, JavaScript, Web Development"/><small>Separate tags with commas</small></label>
              <label className="field span-2"><span>Start date</span><input type="date" {...register('startDate')}/></label>
            </div>
          </motion.section>
        )}
        {step === 2 && (
          <motion.section className="form-card" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }}>
            <div className="form-section-heading"><div><h3>Course media</h3><p>Add a thumbnail and promotional video for the course catalogue.</p></div></div>
            <div className="media-grid">
              <div className="upload-block"><label>Course thumbnail *</label>{thumbnailPreview ? <div className="thumbnail-preview"><img src={thumbnailPreview} alt="Course thumbnail preview"/><button type="button" onClick={() => { setThumbnailPreview(''); setThumbnailName('') }}><Trash2 size={15}/></button></div> : <label className="drop-zone"><input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => handleThumbnail(e.target.files[0])}/><UploadCloud size={28}/><strong>Drop your image here</strong><span>or click to browse</span><small>JPG, PNG or WebP · Max 5 MB</small></label>}{thumbnailName && <div className="file-name"><CheckCircle2 size={14}/>{thumbnailName}</div>}</div>
              <div className="upload-block"><label>Promotional video</label>{videoPreview || videoUrl ? <div className="video-preview"><video src={videoPreview || videoUrl} controls/><button type="button" onClick={() => { if (videoObjectUrl.current) URL.revokeObjectURL(videoObjectUrl.current); videoObjectUrl.current = ''; setVideoPreview(''); setVideoName(''); setVideoMediaId(''); setVideoUrl('') }}><Trash2 size={15}/></button></div> : <label className="drop-zone"><input type="file" accept="video/*" onChange={e => handleVideo(e.target.files[0])}/><Video size={28}/><strong>Drop your video here</strong><span>or click to browse</span><small>MP4, WebM or MOV · Max 100 MB</small></label>}{videoName && <div className="file-name"><CheckCircle2 size={14}/>{videoName}</div>}{videoSaving && <div className="file-name">Saving video in browser storage…</div>}<div className="or-divider"><span>or add a direct video URL</span></div><input className="url-input" value={videoUrl} onChange={e => setVideoUrl(e.target.value)} placeholder="https://example.com/course-video.mp4"/><small className="upload-note">Local video files stay in this browser and are not uploaded to cloud storage.</small></div>
            </div>
          </motion.section>
        )}
        {step === 3 && (
          <motion.section className="form-card" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }}>
            <div className="form-section-heading"><div><h3>Learning details</h3><p>Set learning outcomes and completion requirements.</p></div></div>
            <div className="form-grid">
              <label className="field span-2"><span>Learning outcomes</span><textarea rows="4" placeholder="What should learners be able to do after completing this course?"/></label>
              <label className="field span-2"><span>Required skills</span><input placeholder="e.g. JavaScript, Problem solving, Git"/></label>
              <label className="field span-2"><span>Completion criteria</span><div className="check-grid"><label><input type="checkbox" defaultChecked/> Complete all lessons</label><label><input type="checkbox"/> Pass all quizzes</label><label><input type="checkbox"/> Submit assignments</label><label><input type="checkbox"/> Complete final project</label></div></label>
            </div>
          </motion.section>
        )}
      </form>
      <div className="builder-footer"><button className="secondary-button" disabled={step === 1} onClick={() => setStep(step - 1)}><ChevronLeft size={16}/> Previous</button><div className="step-count">Step {step} of 3</div></div>
    </div>
  )
}

function Curriculum() {
  const { id } = useParams()
  const { courses, setCourses } = useCourses()
  const navigate = useNavigate()
  const course = courses.find(c => c.id === id)
  const [openModules, setOpenModules] = useState({})
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [entryDialog, setEntryDialog] = useState(null)
  if (!course) return <div className="empty-state"><h3>Course not found</h3><button className="secondary-button" onClick={() => navigate('/courses')}>Back</button></div>
  const modules = course.modules || []
  const curriculumSettings = course.curriculumSettings || { dripEnabled: false, dripFrequency: 'Weekly', completionRule: 'Complete all lessons' }
  function update(nextModules) {
    setCourses(prev => prev.map(c => c.id === id ? { ...c, modules: nextModules, updatedAt: new Date().toISOString().slice(0, 10) } : c))
  }
  function updateCurriculumSettings(nextSettings) {
    setCourses(prev => prev.map(c => c.id === id ? {
      ...c,
      curriculumSettings: { ...curriculumSettings, ...nextSettings },
      updatedAt: new Date().toISOString().slice(0, 10),
    } : c))
  }
  function addModule() {
    setEntryDialog({
      title: 'Add module',
      fields: [{ name: 'title', label: 'Module title', placeholder: 'e.g. Frontend Foundations' }],
      submitLabel: 'Add module',
      onSubmit: ({ title }) => {
        update([...modules, { id: String(Date.now()), title, units: [] }])
        setEntryDialog(null)
      },
    })
  }
  function editModule(module) {
    setEntryDialog({
      title: 'Edit module',
      fields: [{ name: 'title', label: 'Module title', initialValue: module.title }],
      submitLabel: 'Save module',
      onSubmit: ({ title }) => {
        update(modules.map(m => m.id === module.id ? { ...m, title } : m))
        setEntryDialog(null)
      },
    })
  }
  function addUnit(module) {
    setEntryDialog({
      title: 'Add unit',
      fields: [{ name: 'title', label: 'Unit title', placeholder: 'e.g. React Essentials' }],
      submitLabel: 'Add unit',
      onSubmit: ({ title }) => {
        update(modules.map(m => m.id === module.id ? { ...m, units: [...m.units, { id: String(Date.now()), title, lessons: [] }] } : m))
        setEntryDialog(null)
      },
    })
  }
  function addLesson(unit, module) {
    setEntryDialog({
      title: 'Add lesson',
      fields: [
        { name: 'title', label: 'Lesson title', placeholder: 'e.g. Introduction to React' },
        { name: 'duration', label: 'Duration', initialValue: '20 min' },
      ],
      submitLabel: 'Add lesson',
      onSubmit: ({ title, duration }) => {
        const lesson = { id: String(Date.now()), title, type: 'Video', duration: duration || '20 min', materials: [] }
        update(modules.map(m => m.id === module.id ? { ...m, units: m.units.map(u => u.id === unit.id ? { ...u, lessons: [...u.lessons, lesson] } : u) } : m))
        setEntryDialog(null)
      },
    })
  }
  function removeLesson(module, unit, lesson) {
    if (!window.confirm(`Delete "${lesson.title}"?`)) return
    update(modules.map(m => m.id === module.id ? { ...m, units: m.units.map(u => u.id === unit.id ? { ...u, lessons: u.lessons.filter(l => l.id !== lesson.id) } : u) } : m))
  }
  async function uploadLessonVideo(module, unit, lesson, file) {
    if (!file) return
    if (!file.type.startsWith('video/')) return toast.error('Please choose a video file')
    if (file.size > 100 * 1024 * 1024) return toast.error('Video must be under 100 MB')
    try {
      const videoMediaId = await saveCourseMedia(file)
      update(modules.map(m => m.id === module.id ? {
        ...m,
        units: m.units.map(u => u.id === unit.id ? {
          ...u,
          lessons: u.lessons.map(l => l.id === lesson.id ? {
            ...l,
            videoMediaId,
            videoFileName: file.name,
          } : l),
        } : u),
      } : m))
      toast.success('Video saved in this browser (not uploaded to cloud)')
    } catch (error) {
      console.error('Unable to save lesson video', error)
      toast.error(error instanceof Error ? error.message : 'Unable to save lesson video')
    }
  }
  function duplicateLesson(module, unit, lesson) {
    update(modules.map(m => m.id === module.id ? { ...m, units: m.units.map(u => u.id === unit.id ? { ...u, lessons: [...u.lessons, { ...lesson, id: String(Date.now()), title: `${lesson.title} Copy` }] } : u) } : m))
  }
  function moveModule(index, direction) {
    const target = index + direction
    if (target < 0 || target >= modules.length) return
    const next = [...modules]
    ;[next[index], next[target]] = [next[target], next[index]]
    update(next)
  }
  return (
    <div className="page curriculum-page">
      <div className="builder-header curriculum-header">
        <div><button className="back-button" onClick={() => navigate('/courses')}><ArrowLeft size={16}/> Back to course</button><h2>Curriculum builder</h2><p>{course.title}</p></div>
        <div className="builder-actions"><button className="secondary-button" onClick={() => setSettingsOpen(v => !v)}><Settings size={16}/> Settings</button><button className="secondary-button" onClick={() => navigate(`/courses/${id}/preview`)}><Eye size={16}/> Preview</button><button className="primary-button" onClick={() => toast.success('Curriculum saved in this browser')}><Save size={16}/> Save curriculum</button></div>
      </div>
      {settingsOpen && <motion.div className="curriculum-settings" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
        <div><label><input type="checkbox" checked={curriculumSettings.dripEnabled} onChange={event => updateCurriculumSettings({ dripEnabled: event.target.checked })}/> Enable drip content</label></div><select aria-label="Drip content frequency" value={curriculumSettings.dripFrequency} onChange={event => updateCurriculumSettings({ dripFrequency: event.target.value })}><option>Weekly</option><option>Monthly</option></select><select aria-label="Course completion rule" value={curriculumSettings.completionRule} onChange={event => updateCurriculumSettings({ completionRule: event.target.value })}><option>Complete all lessons</option><option>Pass all quizzes</option><option>Submit assignments</option></select>
      </motion.div>}
      <div className="curriculum-layout">
        <aside className="curriculum-outline"><h3>Course outline</h3><div className="outline-tree"><strong>{course.title}</strong>{modules.map((m,i) => <button key={m.id} onClick={() => setOpenModules(v => ({ ...v, [m.id]: true }))}>{i + 1}. {m.title}</button>)}</div></aside>
        <main className="curriculum-main">
          {modules.map((module, mi) => (
            <section className="module-card" key={module.id}>
              <div className="module-header">
                <button className="drag-button"><GripVertical size={16}/></button><button className="module-toggle" onClick={() => setOpenModules(v => ({ ...v, [module.id]: !v[module.id] }))}>{openModules[module.id] === false ? <ChevronRight size={17}/> : <ChevronDown size={17}/>}<strong>Module {mi + 1}: {module.title}</strong></button>
                <div className="module-actions"><button onClick={() => moveModule(mi, -1)} aria-label="Move module up"><ChevronUp size={15}/></button><button onClick={() => moveModule(mi, 1)} aria-label="Move module down"><ChevronDown size={15}/></button><button onClick={() => editModule(module)}><Edit3 size={15}/></button><button onClick={() => { if (window.confirm('Delete this module?')) update(modules.filter(m => m.id !== module.id)) }}><Trash2 size={15}/></button></div>
              </div>
              {openModules[module.id] !== false && <div className="module-body">
                {module.units.map(unit => (
                  <div className="unit-card" key={unit.id}>
                    <div className="unit-header"><div><span>UNIT</span><strong>{unit.title}</strong></div><button onClick={() => addLesson(unit, module)}><Plus size={15}/> Add lesson</button></div>
                    <div className="lesson-list">
                      {unit.lessons.map(lesson => (
                        <div className="lesson-row" key={lesson.id}><button className="drag-button"><GripVertical size={15}/></button><div className={`lesson-icon ${lesson.type.toLowerCase()}`}>{lesson.type === 'Video' ? <Video size={16}/> : <FileText size={16}/>}</div><div className="lesson-info"><strong>{lesson.title}</strong><span>{lesson.type} · {lesson.duration}</span></div>
                          {lesson.materials?.map((material, i) => <span className="material-chip" key={i}><FileText size={12}/>{material}</span>)}
                          {lesson.videoFileName && <span className="material-chip"><Video size={12}/>{lesson.videoFileName}</span>}
                          <div className="lesson-actions">
                            {lesson.type === 'Video' && <label className="lesson-upload-video" title="Upload lesson video"><input type="file" accept="video/*" onChange={e => { uploadLessonVideo(module, unit, lesson, e.target.files[0]); e.target.value = '' }}/><UploadCloud size={15}/></label>}
                            <button title="Preview lesson" onClick={() => navigate(`/courses/${id}/learn`)}><Eye size={15}/></button><button title="Duplicate" onClick={() => duplicateLesson(module, unit, lesson)}><Copy size={15}/></button><button title="Delete" onClick={() => removeLesson(module, unit, lesson)}><Trash2 size={15}/></button>
                          </div>
                        </div>
                      ))}
                      {unit.lessons.length === 0 && <button className="add-lesson-empty" onClick={() => addLesson(unit, module)}><Plus size={15}/> Add first lesson</button>}
                    </div>
                  </div>
                ))}
                <button className="add-unit-button" onClick={() => addUnit(module)}><Plus size={16}/> Add unit</button>
              </div>}
            </section>
          ))}
          {modules.length === 0 && <div className="empty-state"><div><FolderKanban size={28}/></div><h3>Start your curriculum</h3><p>Add your first module to begin organising lessons.</p><button className="primary-button" onClick={addModule}><Plus size={16}/> Add module</button></div>}
          {modules.length > 0 && <button className="add-module-button" onClick={addModule}><Plus size={17}/> Add module</button>}
        </main>
      </div>
      {entryDialog && <EntryDialog {...entryDialog} onCancel={() => setEntryDialog(null)}/>}
    </div>
  )
}

function CoursePreview() {
  const { id } = useParams()
  const { courses } = useCourses()
  const navigate = useNavigate()
  const course = courses.find(c => c.id === id)
  const [expanded, setExpanded] = useState({})
  if (!course) return <div className="empty-state"><h3>Course not found</h3></div>
  const lessonCount = course.modules?.reduce((n,m) => n + m.units.reduce((a,u) => a + u.lessons.length, 0), 0) || 0
  return (
    <div className="page preview-page">
      <div className="preview-top"><button className="back-button" onClick={() => navigate(-1)}><ArrowLeft size={16}/> Back</button><div><button className="secondary-button" onClick={() => navigate(`/courses/${id}/edit`)}><Edit3 size={15}/> Edit course</button><button className="primary-button" onClick={() => toast.success('Course ready for learners')}><Eye size={15}/> Learner view</button></div></div>
      <section className="preview-hero">
        <div className="preview-copy"><span className="category-pill">{course.category}</span><h1>{course.title}</h1><p>{course.description}</p><div className="preview-instructor"><span className="avatar">U</span><div><small>Created by</small><strong>Course Instructor</strong></div></div></div>
        <div className="preview-media"><img src={course.thumbnail} alt=""/><button onClick={() => navigate(`/courses/${id}/learn`)}><span><Video size={22}/></span><strong>Preview course</strong></button></div>
      </section>
      <div className="preview-layout">
        <main>
          <section className="preview-section"><h2>What you will learn</h2><div className="outcome-grid"><span><CheckCircle2 size={17}/> Build practical, real-world projects</span><span><CheckCircle2 size={17}/> Apply industry-ready workflows</span><span><CheckCircle2 size={17}/> Develop a professional portfolio</span><span><CheckCircle2 size={17}/> Collaborate using modern tools</span></div></section>
          <section className="preview-section"><h2>Course curriculum</h2><div className="preview-modules">{course.modules?.map((m, i) => <div className="preview-module" key={m.id}><button onClick={() => setExpanded(v => ({...v,[m.id]: !v[m.id]}))}><span><strong>Module {i + 1}</strong><b>{m.title}</b></span>{expanded[m.id] ? <ChevronUp size={18}/> : <ChevronDown size={18}/>}</button>{expanded[m.id] && <div>{m.units.map(u => <div key={u.id} className="preview-unit"><strong>{u.title}</strong>{u.lessons.map(l => <p key={l.id}><Video size={14}/>{l.title}<span>{l.duration}</span></p>)}</div>)}</div>}</div>)}</div></section>
        </main>
        <aside className="preview-sidebar"><div className="preview-stats"><div><BookOpen size={17}/><span><strong>{course.modules?.length || 0}</strong><small>Modules</small></span></div><div><ClipboardCheck size={17}/><span><strong>{lessonCount}</strong><small>Lessons</small></span></div><div><Clock3 size={17}/><span><strong>{course.duration}</strong><small>Duration</small></span></div></div><button className="primary-button full" onClick={() => navigate(`/courses/${id}/learn`)}>Start learning</button><div className="completion-box"><h3>Course completion</h3><label><input type="checkbox" checked readOnly/> Complete all lessons</label><label><input type="checkbox"/> Pass final assessment</label><label><input type="checkbox"/> Submit final project</label></div></aside>
      </div>
    </div>
  )
}

function CoursePlayer() {
  const { id } = useParams()
  const { courses } = useCourses()
  const navigate = useNavigate()
  const course = courses.find(item => item.id === id)
  const [selectedLessonId, setSelectedLessonId] = useState(null)
  const [loadedMedia, setLoadedMedia] = useState(null)
  const [mediaFailure, setMediaFailure] = useState(null)
  const lessons = (course?.modules || []).flatMap(module =>
    module.units.flatMap(unit => unit.lessons.map(lesson => ({ ...lesson, moduleTitle: module.title, unitTitle: unit.title })))
  )
  const lesson = lessons.find(item => item.id === selectedLessonId) || lessons[0]
  const lessonId = lesson?.id
  const lessonType = lesson?.type
  const isFirstLesson = lesson?.id === lessons[0]?.id
  const mediaId = lesson?.videoMediaId || (isFirstLesson ? course?.promoVideoMediaId : '')
  const mediaUrl = lesson?.videoUrl || (isFirstLesson ? course?.promoVideoUrl : '')
  const mediaKey = `${lessonId || ''}:${mediaId || mediaUrl || ''}`
  const videoError = mediaFailure?.key === mediaKey ? mediaFailure.message : ''
  const videoSource = videoError ? '' : (loadedMedia?.lessonId === lessonId ? loadedMedia.url : '') || mediaUrl || ''
  const videoLoading = Boolean(mediaId && !videoSource && !videoError)

  useEffect(() => {
    let active = true
    let objectUrl = ''
    if (!lessonId || lessonType !== 'Video' || !mediaId) return () => { active = false }

    getCourseMedia(mediaId)
      .then(blob => {
        if (!blob) throw new Error('The saved video is no longer available in this browser')
        objectUrl = URL.createObjectURL(blob)
        if (active) setLoadedMedia({ lessonId, url: objectUrl })
        else URL.revokeObjectURL(objectUrl)
      })
      .catch(error => {
        console.error('Unable to load lesson video', error)
        if (active) setMediaFailure({ key: mediaKey, message: error instanceof Error ? error.message : 'Unable to load lesson video' })
      })

    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [lessonId, lessonType, mediaId, mediaKey])

  if (!course) return <div className="empty-state"><h3>Course not found</h3></div>
  return (
    <div className="page player-page">
      <div className="player-header">
        <button className="back-button" onClick={() => navigate(`/courses/${id}/preview`)}><ArrowLeft size={16}/> Course overview</button>
        <div><h2>{course.title}</h2><p>Your learning space</p></div>
        <button className="secondary-button" onClick={() => navigate(`/courses/${id}/curriculum`)}><Edit3 size={15}/> Edit curriculum</button>
      </div>
      <div className="player-layout">
        <main className="player-main">
          {!lesson ? (
            <div className="player-empty"><BookOpen size={30}/><h3>No lessons in this course yet</h3><p>Add modules and lessons before starting the course.</p><button className="primary-button" onClick={() => navigate(`/courses/${id}/curriculum`)}>Open curriculum</button></div>
          ) : lesson.type === 'Video' ? (
            videoLoading ? <div className="player-empty"><span className="loading-dot"/>Loading video from this browser…</div>
              : videoSource ? <video key={videoSource} className="lesson-video" src={videoSource} controls autoPlay playsInline onError={() => setMediaFailure({ key: mediaKey, message: 'This video could not be played. Try uploading an MP4 or WebM file.' })}/>
                : <div className="player-empty"><Video size={30}/><h3>{videoError ? 'Video unavailable' : 'No video attached to this lesson'}</h3><p>{videoError || 'Upload a video in the curriculum builder to play this lesson. Uploaded videos stay in this browser and are not sent to cloud storage.'}</p><button className="primary-button" onClick={() => navigate(`/courses/${id}/curriculum`)}>Open curriculum to add video</button></div>
          ) : (
            <div className="text-lesson-content"><span className="category-pill">{lesson.type} lesson</span><h2>{lesson.title}</h2><p>{lesson.content || 'This lesson does not have any written content yet.'}</p></div>
          )}
          {lesson && <div className="player-lesson-info"><div><small>{lesson.moduleTitle} / {lesson.unitTitle}</small><h2>{lesson.title}</h2><p>{lesson.description || ''}</p></div><span>{lesson.duration}</span></div>}
        </main>
        <aside className="player-outline">
          <div className="player-outline-heading"><h3>Course content</h3><span>{lessons.length} lessons</span></div>
          {course.modules?.map((module, moduleIndex) => (
            <section key={module.id}>
              <h4>Module {moduleIndex + 1}: {module.title}</h4>
              {module.units.map(unit => <div key={unit.id}>
                <p className="player-unit-title">{unit.title}</p>
                {unit.lessons.map(item => <button className={`player-lesson-link ${lesson?.id === item.id ? 'active' : ''}`} key={item.id} onClick={() => setSelectedLessonId(item.id)}>
                  <span>{item.type === 'Video' ? <Video size={15}/> : <FileText size={15}/>}</span><span className="player-lesson-label"><strong>{item.title}</strong><small>{item.duration || item.type}</small></span>{lesson?.id === item.id && <span className="playing-dot"/>}
                </button>)}
              </div>)}
            </section>
          ))}
        </aside>
      </div>
    </div>
  )
}

function EntryDialog({ title, description, fields, submitLabel = 'Save', onCancel, onSubmit }) {
  const [values, setValues] = useState(() => Object.fromEntries(fields.map(field => [field.name, field.initialValue || ''])))
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onCancel])
  function submit(event) {
    event.preventDefault()
    const requiredField = fields.find(field => field.required !== false && !String(values[field.name] || '').trim())
    if (requiredField) {
      toast.error(`${requiredField.label} is required`)
      return
    }
    onSubmit(Object.fromEntries(Object.entries(values).map(([name, value]) => [name, String(value).trim()])))
  }
  return (
    <div className="confirm-overlay" onMouseDown={event => { if (event.target === event.currentTarget) onCancel() }}>
      <section className="entry-dialog" role="dialog" aria-modal="true" aria-labelledby="entry-dialog-title" aria-describedby={description ? 'entry-dialog-description' : undefined}>
        <form onSubmit={submit}>
          <h3 id="entry-dialog-title">{title}</h3>
          {description && <p id="entry-dialog-description">{description}</p>}
          <div className="entry-dialog-fields">
            {fields.map((field, index) => (
              <label key={field.name}>{field.label}<input autoFocus={index === 0} type={field.type || 'text'} value={values[field.name]} placeholder={field.placeholder || ''} onChange={event => setValues(value => ({ ...value, [field.name]: event.target.value }))}/></label>
            ))}
          </div>
          <div className="confirm-actions"><button type="button" className="secondary-button" onClick={onCancel}>Cancel</button><button type="submit" className="primary-button">{submitLabel}</button></div>
        </form>
      </section>
    </div>
  )
}

function GenericPage({ title, subtitle, type }) {
  const [items, setItems] = usePersistentState(`course-builder-${type}`, type === 'categories'
    ? ['Development','Design','Data Science','AI & ML','Business']
    : ['Frontend Foundations','Backend Fundamentals','Project Based Learning'])
  const [dialogOpen, setDialogOpen] = useState(false)
  function addItem() {
    setDialogOpen(true)
  }
  function saveItem({ name }) {
    if (items.some(item => item.toLowerCase() === name.toLowerCase())) {
      toast.error('That name already exists')
      return
    }
    setItems(value => [...value, name])
    setDialogOpen(false)
    toast.success(`${type === 'categories' ? 'Category' : 'Curriculum'} added`)
  }
  function removeItem(name) { if (window.confirm(`Remove "${name}"?`)) setItems(v => v.filter(i => i !== name)) }
  return (
    <div className="page">
      <div className="page-toolbar"><div><h2>{title}</h2><p>{subtitle}</p></div><button className="primary-button" onClick={addItem}><Plus size={16}/> Add {type === 'categories' ? 'category' : 'curriculum'}</button></div>
      <div className="generic-grid">{items.map((item,i) => <article className="generic-card" key={item}><div className={`generic-icon ${i % 3 === 0 ? 'violet' : i % 3 === 1 ? 'blue' : 'green'}`}><Boxes size={19}/></div><div><h3>{item}</h3><p>{i + 3} associated courses</p></div><button onClick={() => removeItem(item)}><Trash2 size={15}/></button></article>)}</div>
      {dialogOpen && <EntryDialog title={`Add ${type === 'categories' ? 'category' : 'curriculum'}`} description={`Create a reusable ${type === 'categories' ? 'course category' : 'curriculum structure'}.`} fields={[{ name: 'name', label: type === 'categories' ? 'Category name' : 'Curriculum name', placeholder: type === 'categories' ? 'e.g. Data Science' : 'e.g. Frontend Foundations' }]} submitLabel="Add" onCancel={() => setDialogOpen(false)} onSubmit={saveItem}/>}
    </div>
  )
}

function Assessments() {
  const [assessment, setAssessment] = usePersistentState('course-builder-assessment', {
    title: 'React Fundamentals Quiz',
    passingPercentage: 70,
    timeLimit: 30,
    questions: [{ id: 1, text: 'Which hook manages component state in React?', options: ['useEffect','useState','useMemo'], answer: 'useState', marks: 5 }],
  })
  function updateQuestion(questionId, update) {
    setAssessment(value => ({
      ...value,
      questions: value.questions.map(question => question.id === questionId ? { ...question, ...update } : question),
    }))
  }
  function addQuestion() {
    setAssessment(value => ({
      ...value,
      questions: [...value.questions, { id: `${Date.now()}-${Math.random()}`, text: 'New assessment question', options: ['Option A','Option B','Option C'], answer: 'Option A', marks: 5 }],
    }))
  }
  function saveSettings() {
    const passingPercentage = Number(assessment.passingPercentage)
    const timeLimit = Number(assessment.timeLimit)
    if (!Number.isFinite(passingPercentage) || passingPercentage < 0 || passingPercentage > 100) {
      toast.error('Passing percentage must be between 0 and 100')
      return
    }
    if (!Number.isFinite(timeLimit) || timeLimit <= 0) {
      toast.error('Time limit must be greater than zero')
      return
    }
    toast.success('Assessment settings saved')
  }
  return (
    <div className="page">
      <div className="page-toolbar"><div><h2>Assessments</h2><p>Create quizzes and configure assessment rules</p></div><button className="primary-button" onClick={addQuestion}><Plus size={16}/> Add question</button></div>
      <div className="assessment-layout"><aside className="panel assessment-settings"><h3>Quiz settings</h3><label>Quiz title<input value={assessment.title} onChange={event => setAssessment(value => ({ ...value, title: event.target.value }))}/></label><label>Passing percentage<div className="percentage-input"><input type="number" min="0" max="100" value={assessment.passingPercentage} onChange={event => setAssessment(value => ({ ...value, passingPercentage: event.target.value }))}/><span>%</span></div></label><label>Time limit<input type="number" min="1" value={assessment.timeLimit} onChange={event => setAssessment(value => ({ ...value, timeLimit: event.target.value }))}/><small>Minutes</small></label><button className="primary-button full" onClick={saveSettings}>Save settings</button></aside>
        <main className="panel question-list"><div className="panel-header"><div><h3>Questions</h3><p>{assessment.questions.length} questions · {assessment.questions.reduce((total, question) => total + Number(question.marks || 0), 0)} marks</p></div></div>{assessment.questions.map((question,i) => <div className="question-card" key={question.id}><div className="question-head"><strong>Question {i + 1}</strong><button aria-label={`Delete question ${i + 1}`} onClick={() => setAssessment(value => ({ ...value, questions: value.questions.filter(item => item.id !== question.id) }))}><Trash2 size={15}/></button></div><input aria-label={`Question ${i + 1} text`} value={question.text} onChange={event => updateQuestion(question.id, { text: event.target.value })}/><div className="option-grid">{question.options.map((option,optionIndex) => <label key={`${question.id}-${optionIndex}`}><input type="radio" name={`q-${question.id}`} checked={option === question.answer} onChange={() => updateQuestion(question.id, { answer: option })}/><input aria-label={`Question ${i + 1} option ${optionIndex + 1}`} value={option} onChange={event => updateQuestion(question.id, { options: question.options.map((item,index) => index === optionIndex ? event.target.value : item), answer: question.answer === option ? event.target.value : question.answer })}/></label>)}</div><div className="question-marks"><span>Marks</span><input aria-label={`Question ${i + 1} marks`} type="number" min="0" value={question.marks} onChange={event => updateQuestion(question.id, { marks: event.target.value })}/></div></div>)}</main>
      </div>
    </div>
  )
}

function SkillsMapping() {
  const [skills, setSkills] = usePersistentState('course-builder-skills', ['React','JavaScript','User Research','Teamwork','Problem Solving','Figma'])
  const [mappings, setMappings] = usePersistentState('course-builder-skill-mappings', {
    'Full Stack Web Development': ['React','JavaScript'],
    'UI/UX Design Fundamentals': ['User Research','Figma'],
  })
  const [selectedSkills, setSelectedSkills] = useState({})
  const [skillDialogOpen, setSkillDialogOpen] = useState(false)
  function addSkill() {
    setSkillDialogOpen(true)
  }
  function saveSkill({ name }) {
    if (skills.some(item => item.toLowerCase() === name.toLowerCase())) {
      toast.error('That skill already exists')
      return
    }
    setSkills(value => [...value, name])
    setSkillDialogOpen(false)
    toast.success('Skill added')
  }
  function removeSkill(skill) {
    setSkills(value => value.filter(item => item !== skill))
    setMappings(value => Object.fromEntries(Object.entries(value).map(([course, courseSkills]) => [course, courseSkills.filter(item => item !== skill)])))
  }
  function addMappedSkill(course) {
    const skill = selectedSkills[course]
    if (!skill) {
      toast.error('Choose a skill to add')
      return
    }
    setMappings(value => ({ ...value, [course]: [...(value[course] || []), skill] }))
    setSelectedSkills(value => ({ ...value, [course]: '' }))
  }
  function removeMappedSkill(course, skill) {
    setMappings(value => ({ ...value, [course]: value[course].filter(item => item !== skill) }))
  }
  return (
    <div className="page"><div className="page-toolbar"><div><h2>Skills Mapping</h2><p>Map technical and soft skills to courses and outcomes</p></div><button className="primary-button" onClick={addSkill}><Plus size={16}/> Add skill</button></div>
      <div className="skills-layout"><section className="panel"><div className="panel-header"><div><h3>Learning skills</h3><p>Skills used across the platform</p></div></div><div className="skill-list">{skills.map((skill,i) => <div key={skill}><span className={`skill-icon ${i % 2 ? 'blue' : 'violet'}`}><Award size={16}/></span><strong>{skill}</strong><span>{i % 2 ? 'Soft skill' : 'Technical skill'}</span><button aria-label={`Remove skill ${skill}`} onClick={() => removeSkill(skill)}><Trash2 size={15}/></button></div>)}</div></section>
      <section className="panel mapping-board"><div className="panel-header"><div><h3>Course mapping</h3><p>Associate skills with learning outcomes</p></div></div>{Object.entries(mappings).map(([course,courseSkills]) => <div className="mapping-row" key={course}><strong>{course}</strong><div>{courseSkills.map(skill => <span key={skill}>{skill} <button aria-label={`Remove ${skill} mapping from ${course}`} onClick={() => removeMappedSkill(course, skill)}><X size={11}/></button></span>)}<select aria-label={`Choose a skill for ${course}`} value={selectedSkills[course] || ''} onChange={event => setSelectedSkills(value => ({ ...value, [course]: event.target.value }))}><option value="">Select skill</option>{skills.filter(skill => !courseSkills.includes(skill)).map(skill => <option key={skill}>{skill}</option>)}</select><button className="add-tag" onClick={() => addMappedSkill(course)}>+ Add</button></div></div>)}</section></div>
      {skillDialogOpen && <EntryDialog title="Add skill" description="Add a technical or soft skill to the workspace." fields={[{ name: 'name', label: 'Skill name', placeholder: 'e.g. Data visualization' }]} submitLabel="Add skill" onCancel={() => setSkillDialogOpen(false)} onSubmit={saveSkill}/>}
    </div>
  )
}

function ProgramsPage() {
  const [programs, setPrograms] = usePersistentState('course-builder-programs', [{id:1,name:'Full Stack Career Accelerator',duration:'6 months',courses:3,status:'Active'}, {id:2,name:'Data Analyst Career Path',duration:'4 months',courses:2,status:'Draft'}])
  const [programDialog, setProgramDialog] = useState(null)
  function openProgramDialog(program = null) {
    setProgramDialog({ mode: program ? 'edit' : 'create', program })
  }
  function saveProgram({ name, duration }) {
    if (programDialog.mode === 'edit') {
      setPrograms(value => value.map(item => item.id === programDialog.program.id ? { ...item, name, duration } : item))
      toast.success('Program updated')
    } else {
      setPrograms(value => [...value,{id:Date.now(),name,duration,courses:1,status:'Draft'}])
      toast.success('Program created as a draft')
    }
    setProgramDialog(null)
  }
  function removeProgram(program) {
    if (!window.confirm(`Delete "${program.name}"?`)) return
    setPrograms(value => value.filter(item => item.id !== program.id))
    toast.success('Program deleted')
  }
  return (
    <div className="page">
      <div className="page-toolbar"><div><h2>Programs</h2><p>Bundle courses into guided career pathways</p></div><button className="primary-button" onClick={() => openProgramDialog()}><Plus size={16}/> Create program</button></div>
      <div className="program-grid">{programs.map((program,index) => <article className="program-card" key={program.id}><div className="program-banner"><span>Program {String(index + 1).padStart(2,'0')}</span><button aria-label={`Delete ${program.name}`} onClick={() => removeProgram(program)}><Trash2 size={15}/></button></div><h3>{program.name}</h3><p><Clock3 size={15}/>{program.duration}</p><p><BookOpen size={15}/>{program.courses} associated courses</p><footer><span className={`status ${program.status.toLowerCase()}`}>{program.status}</span><button onClick={() => openProgramDialog(program)}>Manage <ArrowRight size={14}/></button></footer></article>)}</div>
      {programDialog && <EntryDialog title={programDialog.mode === 'edit' ? 'Edit program' : 'Create program'} description={programDialog.mode === 'edit' ? 'Update this learning program.' : 'Add a new learning program to your workspace.'} fields={[{ name: 'name', label: 'Program name', initialValue: programDialog.program?.name || '', placeholder: 'e.g. Full Stack Career Accelerator' },{ name: 'duration', label: 'Duration', initialValue: programDialog.program?.duration || '3 months', placeholder: 'e.g. 6 months' }]} submitLabel={programDialog.mode === 'edit' ? 'Save changes' : 'Create program'} onCancel={() => setProgramDialog(null)} onSubmit={saveProgram}/>}
    </div>
  )
}

function WorkPage({ type }) {
  const isInternship = type === 'internship'
  const [items, setItems] = useState([{id:1,title:isInternship?'Frontend Developer Intern':'React Developer Apprentice',location:'Bengaluru',duration:'3 months',eligibility:'Final-year or recent graduate'}])
  function addItem() { const title=window.prompt(isInternship?'Internship title':'Apprenticeship title'); if(title) setItems(v=>[...v,{id:Date.now(),title,location:'Remote',duration:'6 months',eligibility:'Open eligibility'}])}
  return <div className="page"><div className="page-toolbar"><div><h2>{isInternship?'Internships':'Apprenticeships'}</h2><p>Manage work-learning opportunities and course associations</p></div><button className="primary-button" onClick={addItem}><Plus size={16}/> Add {isInternship?'internship':'apprenticeship'}</button></div><div className="work-list">{items.map(item=><article className="work-card" key={item.id}><div className="work-icon">{isInternship?<BriefcaseBusiness size={20}/>:<Building2 size={20}/>}</div><div><h3>{item.title}</h3><p><MapPin size={14}/>{item.location}<span>·</span><Clock3 size={14}/>{item.duration}</p><small>{item.eligibility}</small></div><div className="work-actions"><button onClick={()=>toast.success('Eligibility editor opened')}>Edit details</button><button onClick={()=>setItems(v=>v.filter(x=>x.id!==item.id))}><Trash2 size={15}/></button></div></article>)}</div></div>
}

function SettingsPage() {
  const [settings, setSettings] = usePersistentState('course-builder-settings', DEFAULT_WORKSPACE_SETTINGS)
  return (
    <div className="page">
      <div className="page-toolbar">
        <div><h2>Settings</h2><p>Manage workspace and course builder preferences</p></div>
        <button className="primary-button" onClick={() => toast.success('Settings saved in this browser')}><Save size={16}/> Save changes</button>
      </div>
      <div className="settings-grid">
        <section className="panel">
          <h3>Workspace information</h3>
          <label>Organisation name<input value={settings.organizationName} onChange={event => setSettings(value => ({ ...value, organizationName: event.target.value }))}/></label>
          <label>Support email<input type="email" value={settings.supportEmail} onChange={event => setSettings(value => ({ ...value, supportEmail: event.target.value }))}/></label>
          <label>Timezone<select value={settings.timezone} onChange={event => setSettings(value => ({ ...value, timezone: event.target.value }))}><option value="Asia/Kolkata">Asia/Kolkata (IST)</option><option value="UTC">UTC</option></select></label>
        </section>
        <section className="panel">
          <h3>Course defaults</h3>
          <label>Default category<select value={settings.defaultCategory} onChange={event => setSettings(value => ({ ...value, defaultCategory: event.target.value }))}><option>Development</option><option>Design</option><option>Data Science</option><option>AI & ML</option><option>Business</option></select></label>
          <label className="toggle-row"><span><strong>Require curriculum review</strong><small>Before publishing a course</small></span><input type="checkbox" checked={settings.requireCurriculumReview} onChange={event => setSettings(value => ({ ...value, requireCurriculumReview: event.target.checked }))}/></label>
          <label className="toggle-row"><span><strong>Allow public previews</strong><small>Enable learner-facing previews</small></span><input type="checkbox" checked={settings.allowPublicPreviews} onChange={event => setSettings(value => ({ ...value, allowPublicPreviews: event.target.checked }))}/></label>
        </section>
      </div>
    </div>
  )
}

const roleOptions = [
  'Course Creator',
  'Course Instructor',
  'Curriculum Designer',
  'Learning Experience Designer',
  'Mentor',
  'Program Manager',
  'Learning Program Manager',
  'Marketing Specialist',
  'Subject Matter Expert',
  'Teaching Assistant',
  'Trainer',
  'Video Instructor',
  'Virtual Instructor',
  'Visual Designer',
  'Vocational Trainer',
]

function getAutocompleteSuggestions(options, query) {
  const prefix = query.trim().toLowerCase()
  if (!prefix) return []
  if (options.length < 1000) return options.filter(option => option.toLowerCase().startsWith(prefix)).slice(0, 5)

  const matches = []
  for (const option of options) {
    if (option.toLowerCase().startsWith(prefix)) matches.push(option)
    if (matches.length === 5) break
  }
  return matches
}

function AutocompleteField({ id, label, value, onChange, options, placeholder, wide = false }) {
  const [focused, setFocused] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const suggestions = getAutocompleteSuggestions(options, value)
  function choose(option) {
    onChange(option)
    setFocused(false)
    setActiveIndex(-1)
  }
  function handleKeyDown(event) {
    if (event.key === 'Escape') {
      setFocused(false)
      return
    }
    if (!suggestions.length) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex(index => (index + 1) % suggestions.length)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex(index => (index - 1 + suggestions.length) % suggestions.length)
    } else if (event.key === 'Enter' && focused) {
      event.preventDefault()
      choose(suggestions[activeIndex < 0 ? 0 : activeIndex])
    }
  }
  return (
    <label className={`field ${wide ? 'span-2' : ''}`}><span>{label}</span><div className="location-autocomplete">
      <input
        role="combobox"
        aria-label={label}
        aria-autocomplete="list"
        aria-expanded={focused && suggestions.length > 0}
        aria-controls={`${id}-suggestions`}
        aria-activedescendant={focused && activeIndex >= 0 ? `${id}-option-${activeIndex}` : undefined}
        value={value}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={event => { onChange(event.target.value); setActiveIndex(-1) }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
      />
      {focused && suggestions.length > 0 && <div className="location-suggestions" id={`${id}-suggestions`} role="listbox">
        {suggestions.map((option, index) => <button
          type="button"
          id={`${id}-option-${index}`}
          role="option"
          aria-selected={index === activeIndex}
          className={index === activeIndex ? 'selected' : ''}
          key={option}
          onMouseDown={event => event.preventDefault()}
          onClick={() => choose(option)}
        ><MapPin size={14}/>{option}</button>)}
      </div>}
    </div></label>
  )
}

function ProfilePage() {
  const locationCache = useRef(new Map())
  const [locationOptions, setLocationOptions] = useState([])
  const [profile, setProfile] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('course-builder-profile'))
      if (stored) {
        const isOldDefault =
          stored.name === 'Ananya Kumar' &&
          stored.role === 'Course Administrator' &&
          stored.email === 'ananya.kumar@coursebuilder.com'
        if (isOldDefault) return { name: '', role: '', email: '', phone: '', location: '', bio: '', photo: stored.photo || '' }
        return stored
      }
      return {
        name: '',
        role: '',
        email: '',
        phone: '',
        location: '',
        bio: '',
        photo: '',
      }
    } catch {
      return { name: '', role: '', email: '', phone: '', location: '', bio: '', photo: '' }
    }
  })
  const locationInitial = (profile.location || '').trim().charAt(0).toLowerCase()
  useEffect(() => {
    if (!/^[a-z]$/.test(locationInitial)) {
      setLocationOptions([])
      return
    }
    if (locationCache.current.has(locationInitial)) {
      setLocationOptions(locationCache.current.get(locationInitial))
      return
    }
    let active = true
    fetch(`/locations/india/${locationInitial}.json`)
      .then(response => {
        if (!response.ok) throw new Error(`Location dataset request failed: ${response.status}`)
        return response.json()
      })
      .then(data => {
        locationCache.current.set(locationInitial, data)
        if (active) setLocationOptions(data)
      })
      .catch(error => {
        if (active) {
          console.error('Unable to load India location suggestions', error)
          toast.error('Location suggestions could not be loaded')
        }
      })
    return () => { active = false }
  }, [locationInitial])
  function update(field, value) { setProfile(current => ({ ...current, [field]: value })) }
  function handlePhoto(file) {
    if (!file) return
    if (!file.type.startsWith('image/')) return toast.error('Please choose an image file')
    if (file.size > 5 * 1024 * 1024) return toast.error('Profile photo must be under 5 MB')
    const reader = new FileReader()
    reader.onload = () => update('photo', reader.result)
    reader.readAsDataURL(file)
  }
  function saveProfile() {
    localStorage.setItem('course-builder-profile', JSON.stringify(profile))
    window.dispatchEvent(new Event('course-builder-profile-updated'))
    toast.success('Profile updated successfully')
  }
  return (
    <div className="page profile-page">
      <div className="page-toolbar">
        <div><h2>Profile</h2><p>Manage your personal information and account preferences</p></div>
        <button className="primary-button" onClick={saveProfile}><Save size={16}/> Save profile</button>
      </div>
      <div className="profile-layout">
        <aside className="profile-summary panel">
          <div className="profile-photo-wrap">
            {profile.photo ? <img src={profile.photo} alt={profile.name || 'Profile'}/> : <span className="profile-photo">{profile.name ? profile.name.trim().split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase() : 'U'}</span>}
            <label className="photo-edit" title="Change profile photo">
              <input type="file" accept="image/*" onChange={e => handlePhoto(e.target.files[0])}/>
              <UploadCloud size={15}/>
            </label>
          </div>
          <h3>{profile.name || 'Your name'}</h3>
          <p>{profile.role}</p>
          <div className="profile-status"><span/> Active account</div>
          <div className="profile-summary-list">
            <div><MailIcon/><span><small>Email</small><strong>{profile.email}</strong></span></div>
            <div><MapPin size={16}/><span><small>Location</small><strong>{profile.location}</strong></span></div>
          </div>
        </aside>
        <main className="profile-form-column">
          <section className="panel">
            <div className="panel-header"><div><h3>Personal information</h3><p>Update your public profile details</p></div></div>
            <div className="profile-form-grid">
              <label className="field"><span>Full name</span><input value={profile.name} onChange={e => update('name', e.target.value)} placeholder="Your full name"/></label>
              <AutocompleteField id="role" label="Role" value={profile.role} onChange={value => update('role', value)} options={roleOptions} placeholder="Start typing a role"/>
              <label className="field"><span>Email address</span><input type="email" value={profile.email} onChange={e => update('email', e.target.value)} placeholder="name@example.com"/></label>
              <label className="field"><span>Phone number</span><input value={profile.phone} onChange={e => update('phone', e.target.value)} placeholder="+91 00000 00000"/></label>
              <AutocompleteField id="location" label="Location" value={profile.location} onChange={value => update('location', value)} options={locationOptions} placeholder="Start typing a city or location" wide/>
              <small className="location-attribution span-2">Offline populated-place suggestions from <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">GeoNames Gazetteer</a>, licensed under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>.</small>
              <label className="field span-2"><span>About</span><textarea value={profile.bio} onChange={e => update('bio', e.target.value)} rows="4" placeholder="Write a short professional bio"/></label>
            </div>
          </section>
        </main>
      </div>
    </div>
  )
}

function MailIcon() {
  return <span className="mail-icon">@</span>
}

export default App
