import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { ThemeProvider } from './context/ThemeContext.jsx'

import { GoogleOAuthProvider } from '@react-oauth/google';

// Real Google Client ID - update this if you see login errors
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '499114289913-4jjaarcrlfqm1a231ha4p35tggugvj3d.apps.googleusercontent.com';

createRoot(document.getElementById('root')).render(
    <StrictMode>
        <ThemeProvider>
            <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
                <App />
            </GoogleOAuthProvider>
        </ThemeProvider>
    </StrictMode>,
)

