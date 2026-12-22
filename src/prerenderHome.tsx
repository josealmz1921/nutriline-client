import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import HomePage from './components/HomePage';
import { homeDescription, homeTitle } from './components/HomePage/homeContent';

export { homeDescription, homeTitle };

export function renderHome() {
    return renderToString(
        <StaticRouter location="/">
            <HomePage />
        </StaticRouter>
    );
}
