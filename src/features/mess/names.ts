/** Real names for showing people. Adds the username only where two people in the mess share a name. */
export function withClearNames<P extends { name: string; username: string }>(people: P[]): P[] {
  const key = (person: P) => person.name.trim().toLowerCase();
  return people.map((person) => {
    const shared = people.some((other) => other !== person && key(other) === key(person));
    return shared ? { ...person, name: `${person.name} (@${person.username})` } : person;
  });
}

const TITLES = /^(md|mohd|mohammad|mohammed|muhammad|mst|মো|মোঃ|মোহাম্মদ|মোছাঃ)[.:]?$/i;

/** One word for small spaces: the first part of the name that nobody else in the list has. */
export function shortName(name: string, everyone: string[]): string {
  const words = (text: string) => text.replace(/[()]/g, "").split(/\s+/).filter(Boolean);
  const mine = words(name).filter((word, i, all) => all.length === 1 || !TITLES.test(word));
  const taken = new Set(everyone.filter((other) => other !== name).flatMap((other) => words(other.toLowerCase())));
  return mine.find((word) => !taken.has(word.toLowerCase())) ?? mine[0] ?? name;
}
