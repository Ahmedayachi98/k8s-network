export const repository = 'https://github.com/Ahmedayachi98/k8s-network';

/** Build a link that works under the site base path. */
export function withBase(path = ''): string {
  return `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${path}`;
}
