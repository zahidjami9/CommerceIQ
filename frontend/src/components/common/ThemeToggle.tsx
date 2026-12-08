import {useTheme} from '../../hooks/useTheme';
export default function ThemeToggle(){const [dark,setDark]=useTheme();return <button type="button" className="cq-global-theme" aria-label={dark?'Switch to light theme':'Switch to dark theme'} onClick={()=>setDark(!dark)}>{dark?'☀ Light':'☾ Dark'}</button>}
