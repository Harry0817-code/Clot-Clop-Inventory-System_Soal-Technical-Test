// import { useState } from 'react'
import { Route, Routes } from 'react-router-dom'

import HeaderComponent from './components/HeaderComponent'
import LoginPage from './pages/LoginPage'

function App() {
  // const [count, setCount] = useState(0)

  return (
    <>
    <header>
      <HeaderComponent />
    </header>
    <main>
      <Routes>
        <Route path='/' element={<LoginPage />}/>
      </Routes>
    </main>
    </>
  )
}

export default App
