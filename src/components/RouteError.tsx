import { isRouteErrorResponse, useRouteError } from 'react-router';
import { Problem } from './Problem';

/** Error on a page, for instance a part of the app that no longer exists on the server after an update. */
export default function RouteError() {
  const error = useRouteError();
  if (error instanceof Error && /dynamically imported module|Failed to fetch|Importing a module script failed/i.test(error.message)) {
    return <Problem title="Je tu nová verze">Tuhle stránku je potřeba načíst znovu. Tvůj pokrok zůstává.</Problem>;
  }
  const detail = isRouteErrorResponse(error) ? `${error.status} ${error.statusText}` : error instanceof Error ? error.message : undefined;
  return (
    <Problem title="Něco se pokazilo" detail={detail}>
      Tvůj pokrok je v pořádku. Zkus stránku načíst znovu.
    </Problem>
  );
}
