import { describe, it, expect } from 'vitest';
import { migrateProjects } from './projects';

describe('persisted project migration', () => {
  it('upgrades v1 projects with empty studio collections and keeps data', () => {
    const v1 = { projects: [{ id: 'p1', title: 'Old', tasks: [{ id: 't' }] }], activeId: 'p1' };
    const out = migrateProjects(v1, 1);
    expect(out.activeId).toBe('p1');
    expect(out.projects[0]).toMatchObject({ title: 'Old', storyboard: [], moodboard: [], locations: [], costumes: [], sequence: [], subtitles: [] });
    expect(out.projects[0].tasks).toHaveLength(1);
  });
  it('handles empty state', () => expect(migrateProjects(undefined, 1)).toEqual({ projects: [], activeId: null }));
});
