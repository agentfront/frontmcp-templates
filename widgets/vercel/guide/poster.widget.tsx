interface Poster {
  title: string;
  day: string;
  starts: string;
  about: string;
}

/** `output` is what the tool answered. It is empty until the chat sends it. */
export default function PosterWidget({ output }: { output: Poster | null }) {
  if (!output) return <p>Looking for the poster…</p>;
  return (
    <main style={{ padding: 24, borderRadius: 16, background: '#a32f3e', color: '#fff', fontFamily: 'system-ui' }}>
      <h1 style={{ margin: 0 }}>{output.title}</h1>
      <p>{output.about}</p>
      <b>
        {output.day}, {output.starts}
      </b>
    </main>
  );
}
