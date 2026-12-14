// A game's platforms, from its achievements page's Game Information, which links each ("Xbox One, Xbox Series X|S,
// Windows (Windows 10)" gives three); empty when the page gives none
export const readGamePlatforms = (gameDocument: Document): string[] => {
  const term = [...gameDocument.querySelectorAll('.gameinfo dl.game-info dt')].find(
    (dt) => dt.textContent.trim() === 'Platform'
  );
  return [...(term?.nextElementSibling?.querySelectorAll('a') ?? [])]
    .map((link) => link.textContent.trim())
    .filter(Boolean);
};
