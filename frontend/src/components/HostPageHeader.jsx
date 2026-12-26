
import './HostWorkspace.css';

function HostPageHeader({ title, subtitle, action, eyebrow, artwork }) {
  return (
    <div className="host-page-header">
      {artwork}
      <div className="host-page-header__text">
        {eyebrow && <p className="workspace-kicker">{eyebrow}</p>}
        <h1 className="host-page-header__title">{title}</h1>
        {subtitle && <p className="host-page-header__subtitle">{subtitle}</p>}
      </div>
      {action && <div className="host-page-header__action">{action}</div>}
    </div>
  );
}

export default HostPageHeader;
