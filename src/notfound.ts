import '@fontsource/montserrat/700.css';
import '@fontsource/montserrat/800.css';
import '@fontsource/montserrat/900.css';
import '@fontsource-variable/inter-tight/wght.css';
import './styles/main.css';

const s = document.createElement('style');
s.textContent = `.nf{position:relative;min-height:100svh;display:grid;align-items:center;overflow:hidden}
.nf__bg{position:absolute;inset:0;background:url(${import.meta.env.BASE_URL}art/contours-wide.svg) center/cover;opacity:.16}
.nf__in{position:relative}.nf__t{margin:22px 0 18px;font-family:var(--display);font-weight:900;text-transform:uppercase;font-size:clamp(48px,11vw,170px);line-height:.88;letter-spacing:-.04em}
.nf__p{max-width:460px;color:#3d433e;font-size:18px;margin-bottom:28px}`;
document.head.appendChild(s);
(document.getElementById('home') as HTMLAnchorElement).href = import.meta.env.BASE_URL;
