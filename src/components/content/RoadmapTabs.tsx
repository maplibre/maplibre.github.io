/**
 * The project chips above the roadmap pages: Overview plus one per imported roadmap project, the current one marked.
 */
import { ChipLink, Chips } from '@/components/ui/Chip';
import { roadmap } from '@/content/site';

export function RoadmapTabs({ active }: { active?: string }) {
  return (
    <Chips as="nav" className="ml-catnav" label="Roadmap projects">
      <ChipLink href="/about/roadmap/" current={!active}>
        Overview
      </ChipLink>
      {roadmap.projects.map((p) => (
        <ChipLink key={p.slug} href={`/about/roadmap/${p.slug}/`} current={active === p.slug}>
          {p.name}
        </ChipLink>
      ))}
    </Chips>
  );
}

export function StatusTag({ status }: { status: string }) {
  const k = status.toLowerCase().replace(/\s+/g, '-');
  return <span className={`ml-status ml-status--${k}`}>{status}</span>;
}
