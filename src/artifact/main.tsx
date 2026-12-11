// 아티팩트용 진입점: #주소에 따라 화면을 바꿔 보여 줘요.
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../app/globals.css';
import Landing from '../app/page';
import InputPage from '../app/input/page';
import ResultPage from '../app/result/page';
import HomePage from '../app/home/page';
import ProfilePage from '../app/profile/page';
import ReadingPage from '../app/reading/page';
import PrivacyPage from '../app/privacy/page';
import FriendsPage from '../app/friends/page';

const PAGES: Record<string, () => React.ReactElement | null> = {
  start: Landing,
  input: InputPage,
  result: ResultPage,
  home: HomePage,
  profile: ProfilePage,
  reading: ReadingPage,
  privacy: PrivacyPage,
  friends: FriendsPage,
};

function App() {
  const read = () => location.hash.replace('#', '') || 'start';
  const [page, setPage] = useState(read);
  useEffect(() => {
    const on = () => { setPage(read()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const Page = PAGES[page] ?? Landing;
  return <main className="app"><Page key={page} /></main>;
}

createRoot(document.getElementById('root')!).render(<App />);
