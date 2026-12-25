import {createRoot} from 'react-dom/client'
import {MemoryRouter,Routes,Route} from 'react-router-dom'
import './src/index.css'
import {SidebarProvider} from './src/context/SidebarContext'
import {AuthProvider} from './src/context/AuthContext'
import {ToastProvider} from './src/context/ToastContext'
import StudentLayout from './src/layouts/StudentLayout'
import Discover from './src/pages/StudentDiscover'
import Clubs from './src/pages/StudentClubs'
import Feedback from './src/pages/StudentFeedback'
import Recruitments from './src/pages/RecruitmentsPreview'
import Support from './src/pages/StudentSupport'
import api from './src/api/axios'
import campus from './src/assets/student-campus.webp'
import mountains from './src/assets/mountains.webp'
import temple from './src/assets/temple.webp'
const mode=location.search.slice(1)
const images=[campus,temple,mountains,temple,campus,mountains,temple,campus].map(path=>new URL(path,location.origin).href)
const dateTime='2027-02-05T10:30:00Z'
const clubs=['Photography Society','Design & Architecture Club','Arts Council'].map((name,i)=>({_id:'club'+i,name,description:'Meet students who share a passion for photography. Join walks, workshops and critiques throughout the year.',categories:['Creative','Art & Design'],establishedYear:2020,memberCount:45,eventsHosted:3,hostId:{name:'Sam Example',email:'sample@example.org',settings:{instagramUrl:'example'}},teamMembers:['Alex Example','Jamie Example','Ali Example','A Very Long Name Example'].map((name,i)=>({_id:i,name,level:i<2?1:2,role:'Coordinator',email:'sample@example.org',contactNumber:'000'})),galleries:[8,1,0,3].map((n,i)=>({_id:i,title:['Spring showcase','Film screening','Archived','Festival'][i],date:dateTime,images:images.slice(0,n)}))}))
const formId={_id:'form',fields:[{label:'Your name',type:'short_answer',id:'a',required:true}]}
const events=['An afternoon of street photography','Building a portfolio','Winter showcase'].map((title,i)=>({_id:'event'+i,title,dateTime,description:'Meet on campus for an afternoon of guided walks and hands-on activities.',clubId:clubs[i],location:'Studio 2, Arts Building',coverImage: i<2? images[i] : null,isPaid:i===1,fee:i===1?200:0,formId:i===1?formId:null}))
const roles=['Editorial coordinator','Design lead','Event planning team'].map((title,i)=>({_id:'r'+i,title,description:events[i].description,deadline:dateTime,clubId:clubs[i],status:'Open',formId:i===0?formId:null}))
const support=[{_id:'abc12345',subject:'Payment verification',status:'Open',description:'Priority: Urgent\nCategory: Payment Issue\nClub: Photography Society\n\nMessage:\nChecking my payment with UTR 99881122 for the darkroom workshop.',createdAt:dateTime,type:'Support',messages:[{role:'host',text:'We received your message and are verifying the receipt.',timestamp:dateTime}],clubId:clubs[0]},{_id:'bca45678',subject:'Entry information',status:'Resolved',description:'Where is the entry gate for the evening critique?',createdAt:dateTime,type:'Support'},{_id:'cba76543',subject:'Feedback for Winter showcase',type:'Feedback',eventId:events[2]._id,description:'Rating: 4 Stars\nFeedback: A memorable evening.',createdAt:dateTime,clubId:clubs[2]}]
const data={'/events':events,'/clubs':clubs,'/support/me':support,'/events/registrations/student/me':(mode==='feedback'?events:events.slice(2)).map(eventId=>({eventId})),'/recruitments':roles,'/applications/student/sample':[{recruitmentId:roles[2]}]}
api.defaults.adapter=async config=>{
  if(config.method==='post'){
    const body=typeof config.data==='string'?JSON.parse(config.data):config.data||{}
    const replyMatch=config.url?.match(/^\/support\/([^/]+)\/reply$/)
    if(replyMatch){
      const target=support.find(item=>item._id===replyMatch[1])
      if(target){
        target.messages=[...(target.messages||[]),{role:'user',sender:'Student',text:body.text,timestamp:new Date().toISOString()}]
        return {config,status:200,data:target}
      }
    }
    if(config.url==='/support'){
      const created={_id:'preview'+support.length,status:'Open',createdAt:new Date().toISOString(),type:body.type||'Support',subject:body.subject,description:body.description,clubId:clubs.find(c=>c._id===body.clubId)||null,messages:[]}
      support.unshift(created)
      return {config,status:200,data:created}
    }
    return {config,status:200,data:{_id:'preview1'}}
  }
  return {config,status:200,data:data[config.url]||[]}
}
createRoot(document.getElementById('root')).render(<ToastProvider><AuthProvider><SidebarProvider><MemoryRouter initialEntries={['/student/'+(mode||'discover')]}><Routes>
<Route element={<StudentLayout/>}>{Object.entries({discover:Discover,clubs:Clubs,feedback:Feedback,recruitments:Recruitments,support:Support}).map(([path,Page])=><Route key={path} path={'/student/'+path} element={<Page/>}/>)}</Route>
</Routes></MemoryRouter></SidebarProvider></AuthProvider></ToastProvider>)
