import { useState } from 'react'
import { useLang } from '../i18n/i18n.js'
import { refreshApp } from '../lib/pwa.js'
import { useIsStandalone } from '../lib/useIsStandalone.js'
import { RefreshIcon } from './icons.js'
import styles from './RefreshButton.module.css'

/**
 * A small round reload button for the installed app, which has no browser reload button:
 * just the arrows icon, no visible text (the label is for screen readers only). In a
 * browser tab it renders nothing.
 */
export function RefreshButton() {
  const { t } = useLang()
  const standalone = useIsStandalone()
  const [refreshing, setRefreshing] = useState(false)
  if (!standalone) return null
  return (
    <button
      type="button"
      className={styles.button}
      data-refreshing={refreshing || undefined}
      aria-label={t('common.refresh')}
      disabled={refreshing}
      onClick={() => {
        setRefreshing(true)
        refreshApp()
      }}
    >
      <RefreshIcon width={20} height={20} aria-hidden="true" focusable="false" />
    </button>
  )
}
