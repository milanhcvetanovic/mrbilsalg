// Relative URLs work from both https://mrbilsalg.no/ and https://mrbilsalg.no/test/.
export const siteUrl = (path: string) => new URL(path, document.baseURI).toString();
