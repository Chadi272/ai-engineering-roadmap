import { go } from '../router.js'
import { Icon, PageHeader } from '../components/ui.jsx'

export default function MoreScreen() {
  return (
    <div className="screen narrow">
      <PageHeader title="More" />
      <div className="list">
        <button className="list-row" onClick={() => go('/library')}>
          <span className="row-icon"><Icon name="library" size={18} /></span>
          <span className="grow"><span className="row-title">Library</span><span className="row-sub">Glossary and cheat sheets</span></span>
          <Icon name="chevron" size={18} className="muted" />
        </button>
        <button className="list-row" onClick={() => go('/settings')}>
          <span className="row-icon"><Icon name="settings" size={18} /></span>
          <span className="grow"><span className="row-title">Settings</span><span className="row-sub">Theme, text size, sound, export and import</span></span>
          <Icon name="chevron" size={18} className="muted" />
        </button>
      </div>
      <p className="signature center">AI Engineering Roadmap · by Chadi Ghosn</p>
    </div>
  )
}
