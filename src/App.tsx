import { AuthModal, Toasts } from './components/ui';
import { Footer, Header, Quicklist } from './components/Layout';
import { AccountPage } from './pages/AccountPage';
import { CategoryPage } from './pages/CategoryPage';
import { NotFoundPage } from './pages/HelpPage';
import { DownloadsPage, FAQPage, RulesPage } from './pages/InfoPages';
import { HomePage } from './pages/HomePage';
import { MediaPage } from './pages/MediaPage';
import { MembersPage, GroupsPage } from './pages/MembersGroupsPages';
import { MessagesPage } from './pages/MessagesPage';
import { ProfilePage } from './pages/ProfilePage';
import { SearchPage } from './pages/SearchPage';
import { UploadPage } from './pages/UploadPage';
import { useHashRoute } from './router';
import { StoreProvider, useStore } from './store';

function RoutedPage() {
  const route = useHashRoute();
  const { segments, query } = route;

  if (segments.length === 0) {
    return <HomePage tab={query.get('tab')} />;
  }

  const [first, second] = segments;

  switch (first) {
    case 'video':
      return <CategoryPage kind="video" />;
    case 'music':
      return <CategoryPage kind="music" />;
    case 'images':
      return <CategoryPage kind="image" />;
    case 'groups':
      return segments.length === 1 ? <GroupsPage /> : <NotFoundPage />;
    case 'members':
      return segments.length === 1 ? <MembersPage /> : <NotFoundPage />;
    case 'upload':
      return segments.length === 1 ? <UploadPage /> : <NotFoundPage />;
    case 'messages':
      return <MessagesPage username={second} />;
    case 'media':
      return second ? <MediaPage id={second} /> : <NotFoundPage />;
    case 'profile':
      return second ? <ProfilePage username={second} /> : <NotFoundPage />;
    case 'search':
      return <SearchPage query={query.get('q') ?? ''} type={query.get('type')} />;
    case 'help':
    case 'faq':
      return segments.length === 1 ? <FAQPage /> : <NotFoundPage />;
    case 'downloads':
      return segments.length === 1 ? <DownloadsPage /> : <NotFoundPage />;
    case 'rules':
      return segments.length === 1 ? <RulesPage /> : <NotFoundPage />;
    case 'account':
      return segments.length === 1 ? <AccountPage initialMode={query.get('mode') ?? undefined} /> : <NotFoundPage />;
    default:
      return <NotFoundPage />;
  }
}

function Shell() {
  const { player } = useStore();
  const route = useHashRoute();

  return (
    <div className={`app-shell ${player.queue.length ? 'has-quicklist' : ''}`}>
      <Header pathname={route.pathname} />
      <main id="main-content" className="page-area">
        <RoutedPage />
      </main>
      <Footer />
      <Quicklist />
      <AuthModal />
      <Toasts />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}
