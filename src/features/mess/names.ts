/** Real names for showing people. Adds the username only where two people in the mess share a name. */
export function withClearNames<P extends { name: string; username: string }>(people: P[]): P[] {
  const key = (person: P) => person.name.trim().toLowerCase();
  return people.map((person) => {
    const shared = people.some((other) => other !== person && key(other) === key(person));
    return shared ? { ...person, name: `${person.name} (@${person.username})` } : person;
  });
}
