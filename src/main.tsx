import { render } from 'preact';
import { App } from './ui/App';
import { getLang } from './i18n/i18n';
import './ui/styles.css';

document.documentElement.lang = getLang();
render(<App />, document.getElementById('app')!);
