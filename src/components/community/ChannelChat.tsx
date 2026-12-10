/**
 * Participate hero: the three places the community talks, as messages arriving one after another,
 * with a typing indicator under them. Decorative (the channel list below is the real content).
 */
const MESSAGES = [
  { from: 'GitHub', text: 'Issues, pull requests and discussions, in the open' },
  { from: 'Slack', text: '#maplibre and a channel per project' },
  { from: 'Steering Committee', text: 'A video call every month, open to everyone' },
];

export function ChannelChat() {
  return (
    <div className="ml-chat" aria-hidden>
      {MESSAGES.map((m, i) => (
        <div key={m.from} className="ml-chat__msg" data-side={i % 2 ? 'right' : 'left'} style={{ ['--i' as string]: i }}>
          <span className="ml-chat__from">{m.from}</span>
          <span className="ml-chat__text">{m.text}</span>
        </div>
      ))}
      <div className="ml-chat__typing" style={{ ['--i' as string]: MESSAGES.length }}>
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}
