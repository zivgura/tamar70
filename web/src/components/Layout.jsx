import { useSyncExternalStore } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { isBlockedDevice, onBlockedChange } from '../api/client.js'
import { LANGS, useLang } from '../i18n/i18n.js'
import { Button } from './Button.jsx'
import { RefreshButton } from './RefreshButton.jsx'
import styles from './Layout.module.css'
import statusStyles from './Status.module.css'

const OPTIONS = [
  { lang: LANGS.HE, short: 'עב', name: 'עברית' },
  { lang: LANGS.EN, short: 'EN', name: 'English' },
]

/** A two-way toggle between the Hebrew and English site; the current one is filled in. */
function LanguageToggle() {
  const { lang, setLang } = useLang()
  return (
    <div className={styles.lang} role="group" aria-label="Language / שפה">
      {OPTIONS.map((o) => (
        <button
          key={o.lang}
          type="button"
          lang={o.lang}
          className={styles.langOption}
          aria-pressed={lang === o.lang}
          aria-label={o.name}
          onClick={() => setLang(o.lang)}
        >
          {o.short}
        </button>
      ))}
    </div>
  )
}

/**
 * The page frame: site name, a reload button in the installed app, the language switch, and
 * "Add a story" except in the add flow.
 */
export function Layout() {
  const { pathname } = useLocation()
  const { t } = useLang()
  // A device on the block list sees only a plain notice, nothing of the site.
  const blocked = useSyncExternalStore(onBlockedChange, isBlockedDevice)
  if (blocked) {
    return (
      <div className={statusStyles.message} role="alert">
        <p>{t('blocked.message')}</p>
      </div>
    )
  }
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <Link to="/" className={styles.brand}>
          {t('site.name')}
        </Link>
        <div className={styles.tools}>
          <RefreshButton />
          <LanguageToggle />
          {!pathname.startsWith('/add') && (
            <Button as={Link} to="/add" variant="secondary" size="small">
              {t('common.addStory')}
            </Button>
          )}
        </div>
      </header>
      <main className={styles.main}>
        <Outlet />
      </main>
    </div>
  )
}
