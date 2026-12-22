import { useStore } from '../store';
import { Icon, type IconName } from '../components/Icons';
import { PixelPal } from '../components/ui';

const HELP_CARDS: { title: 'help.introTitle' | 'help.demoTitle' | 'help.quicklistTitle' | 'help.langTitle' | 'help.dataTitle' | 'help.researchTitle'; text: 'help.introText' | 'help.demoText' | 'help.quicklistText' | 'help.langText' | 'help.dataText' | 'help.researchText'; icon: IconName }[] = [
  { title: 'help.introTitle', text: 'help.introText', icon: 'info' },
  { title: 'help.demoTitle', text: 'help.demoText', icon: 'user' },
  { title: 'help.quicklistTitle', text: 'help.quicklistText', icon: 'list' },
  { title: 'help.langTitle', text: 'help.langText', icon: 'globe' },
  { title: 'help.dataTitle', text: 'help.dataText', icon: 'lock' },
  { title: 'help.researchTitle', text: 'help.researchText', icon: 'search' },
];

export function HelpPage() {
  const { t, openAuth } = useStore();
  return (
    <div className="sheet help-sheet">
      <div className="page-hero page-hero-help">
        <div className="page-hero-text">
          <div className="breadcrumb">
            <a href="#/">{t('nav.home')}</a>
            <span aria-hidden="true">/</span>
            <span>{t('top.help')}</span>
          </div>
          <h1>{t('help.title')}</h1>
          <p>{t('help.subtitle')}</p>
        </div>
        <span className="page-hero-pal" aria-hidden="true"><PixelPal variant="blue" /></span>
      </div>

      <div className="help-grid">
        {HELP_CARDS.map((card) => (
          <section className="help-card" key={card.title}>
            <span className="help-card-icon"><Icon name={card.icon} size={20} /></span>
            <div>
              <h2>{t(card.title)}</h2>
              <p>{t(card.text)}</p>
              {card.title === 'help.demoTitle' && (
                <button type="button" className="btn btn-primary btn-small" onClick={() => openAuth('login')}>
                  <Icon name="user" size={12} /> {t('auth.loginRegister')}
                </button>
              )}
              {card.title === 'help.researchTitle' && (
                <a className="btn btn-ghost btn-small" href="/HISTORICAL_RESEARCH.md" target="_blank" rel="noreferrer">
                  <Icon name="info" size={12} /> {t('help.researchLink')}
                </a>
              )}
            </div>
          </section>
        ))}
      </div>

      <div className="help-demo-strip">
        <div>
          <strong>TRILORA · 2009–2012</strong>
          <span>{t('footer.classicText')}</span>
        </div>
        <a className="btn btn-pink" href="#/">
          <Icon name="home" size={13} /> {t('help.back')}
        </a>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  const { t } = useStore();
  return (
    <div className="sheet">
      <div className="empty-box not-found-box">
        <span className="empty-icon"><Icon name="info" size={34} /></span>
        <h1>{t('notFound.title')}</h1>
        <p>{t('notFound.text')}</p>
        <a href="#/" className="btn btn-primary">
          <Icon name="home" size={13} /> {t('notFound.home')}
        </a>
      </div>
    </div>
  );
}
