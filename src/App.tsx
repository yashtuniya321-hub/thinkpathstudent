import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ConceptCardDrawer } from './components/ConceptCardDrawer';
import { LandingPage } from './components/LandingPage';
import { TutorWorkspace } from './components/TutorWorkspace';

function getRouteFromLocation(): 'landing' | 'practice' {
  return window.location.pathname === '/practice' ? 'practice' : 'landing';
}

export function App() {
  const [route, setRoute] = useState<'landing' | 'practice'>(
    getRouteFromLocation
  );
  const [conceptOpen, setConceptOpen] = useState(false);
  const [drawerSolutionUnlocked, setDrawerSolutionUnlocked] = useState(false);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const onPopState = () => {
      setRoute(getRouteFromLocation());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = (next: 'landing' | 'practice') => {
    const targetPath = next === 'practice' ? '/practice' : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setRoute(next);
  };

  return (
    <>
      <AnimatePresence mode="wait">
        {route === 'landing' ? (
          <motion.div
            key="landing"
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.22 }}
          >
            <LandingPage
              onStartPractice={() => navigate('practice')}
              onOpenConceptCard={() => {
                setDrawerSolutionUnlocked(false);
                setConceptOpen(true);
              }}
            />
          </motion.div>
        ) : (
          <motion.div
            key="practice"
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.22 }}
          >
            <TutorWorkspace
              onBackHome={() => navigate('landing')}
              onOpenConceptCard={(unlocked) => {
                setDrawerSolutionUnlocked(unlocked);
                setConceptOpen(true);
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <ConceptCardDrawer
        open={conceptOpen}
        onClose={() => setConceptOpen(false)}
        solutionUnlocked={drawerSolutionUnlocked}
      />
    </>
  );
}

export default App;
