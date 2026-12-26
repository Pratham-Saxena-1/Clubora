import {createRoot} from 'react-dom/client'
import './src/index.css'
import {MemoryRouter,Routes,Route} from 'react-router-dom'
import {ToastProvider} from './src/context/ToastContext'
import {SidebarProvider} from './src/context/SidebarContext'
import {AuthProvider} from './src/context/AuthContext'
import StudentLayout from './src/layouts/StudentLayout'
import HostLayout from './src/layouts/HostLayout'
import StudentOverview from './src/components/StudentOverview'
import HostDashboard from './src/pages/HostDashboard'
import api from './src/api/axios'
api.defaults.adapter=async config=>({config,status:200,data:config.url==='/clubs/my-club'?{_id:'1',name:'Art Society'}:[]})
const page=location.search.slice(1)
createRoot(document.getElementById('root')).render(page==='mobile'?<div style={{display:'flex'}}>{[390,320,480].map((width,i)=><iframe title={'preview'+width} src={i===2?'?host':'?student'} width={width} height="680" key={width} style={{border:'1px solid #ddd'}}/>)}</div>:<ToastProvider><AuthProvider><SidebarProvider><MemoryRouter initialEntries={['/'+page+'/dashboard']}><Routes>
<Route element={<StudentLayout/>}><Route path="/student/dashboard" element={<StudentOverview name="Alex" registrations={[]} applications={[]} certificates={[]}/>}/></Route>
<Route element={<HostLayout/>}><Route path="/host/dashboard" element={<HostDashboard/>}/></Route>
</Routes></MemoryRouter></SidebarProvider></AuthProvider></ToastProvider>)
