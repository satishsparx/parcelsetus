import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { ThemeProvider } from './app/theme/ThemeProvider.jsx';
import { AppFeedbackProvider } from './app/feedback/AppFeedback.jsx';
import './styles.css';
import './theme.css';

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <ThemeProvider>
      <AppFeedbackProvider>
        <App />
      </AppFeedbackProvider>
    </ThemeProvider>
  </BrowserRouter>,
);
