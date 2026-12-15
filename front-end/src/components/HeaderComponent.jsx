import { ShirtIcon, CalendarDays } from 'lucide-react'

function HeaderComponent() {
  return (
    <>
      <div className='logo-header'>
        <span><ShirtIcon style={{ width: '1.8rem', height: '1.8rem' }} /></span>
        <p>Clot-Clop</p>
      </div>
      <div className="date-header">
        <span style={{ display: 'flex' }}><CalendarDays /></span>
        {new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric" }).format(new Date())}
      </div>
    </>
  );
}

export default HeaderComponent;