/** A running visualization used by the anim specs (02-tutor, 04-voice). */
/** Two scenes: an SVG graph (4 steps, the last a full-state line) and a Mermaid list (1 step). 7 steps in all. */
export const DFS = [
  '```anim',
  'title: DFS from A',
  'key: visited=on the stack, done=finished',
  'scene: The graph | Every node starts unvisited.',
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 300">' +
    '<g id="a"><circle cx="60" cy="60" r="20"/><text x="60" y="100">–</text></g>' +
    '<g id="b"><circle cx="160" cy="60" r="20"/><text x="160" y="100">–</text></g>' +
    '<g id="c"><circle cx="260" cy="60" r="20"/><text x="260" y="100">–</text></g>' +
    '<line id="ab" x1="80" y1="60" x2="140" y2="60" stroke="black"/>' +
    '<text id="note" x="20" y="200">every node finished</text></svg>',
  'start: -note',
  'step: a=visited; a.text="1/–" | Start at A: discovered at 1.',
  'step: ab=visited; b=visited; b.text="2/–" | Go to B: discovered at 2.',
  'step: b=done; b.text="2/3" | B is finished at 3.',
  'state: a=done; b=done; a.text="1/4"; b.text="2/3"; +note | All done: A finishes last, at 4.',
  'scene: Finish order | Now list the nodes by finish time.',
  'flowchart LR',
  '  A --> B',
  'step: A=visited | A finished last, so it comes first.',
  '```',
].join('\n');
export const DFS_BODY = DFS.split('\n').slice(1, -1).join('\n');
