/**
 * removedFileExpectation — says when an open form may lose a picture at its next save, from what the saves before did.
 *
 * Why: the random orders (./removedFileOrders.ts) must tell a loss the service allows from a fault. So the answer comes
 *      from the steps alone, and never from what the service has stored or deleted.
 * Spec: H5P-004, H5P-006
 * Invariants: a form, which is open for 24 hours at most, may lose a picture only when
 *   - it names an upload that is over twelve hours old, or
 *   - it names a pasted piece's file that was removed 24 hours before or more from the activity it was copied from, or
 *   - since the file was removed, or by the same save, its activity has removed as many other files as the limit allows.
 * Collaborators: ./removedFileOrders.ts.
 * Tests: used by apps/server/test/h5p/storage/removedFileOrders.int.test.ts
 */

/** What the saves of an order leave behind. Files are named `<activity>/<name>`. */
export class RemovedFileExpectation {
  private readonly uploads = new Map<string, number>();
  private readonly removed = new Map<string, { hours: number; readonly save: number }>();
  private readonly pastLimit = new Set<string>();
  private saves = 0;

  /** @param kept - How many removed files an activity keeps. */
  constructor(private readonly kept: number) {}

  /** An upload was made. */
  uploaded(name: string): void {
    this.uploads.set(name, 0);
  }

  /**
   * Time passes.
   * @param hours - How much.
   * @returns The uploads whose twelve hours ended meanwhile.
   */
  hoursPass(hours: number): string[] {
    for (const file of this.removed.values()) file.hours += hours;
    const ended = [...this.uploads].filter(([, age]) => age <= 12 && age + hours > 12);
    for (const [name, age] of this.uploads) this.uploads.set(name, age + hours);
    return ended.map(([name]) => name);
  }

  /**
   * A save was stored.
   * @param activity - The activity.
   * @param before - The files it had in use before the save.
   * @param after - The files it has in use now.
   * @returns How many removed files are in use again, and how many the limit may have taken by now.
   */
  saved(
    activity: string,
    before: readonly string[],
    after: readonly string[],
  ): { back: number; past: number } {
    this.saves += 1;
    const key = (name: string): string => `${activity}/${name}`;
    const back = after.filter((name) => this.removed.delete(key(name))).length;
    for (const name of after) this.pastLimit.delete(key(name));
    for (const name of before)
      if (!after.includes(name)) this.removed.set(key(name), { hours: 0, save: this.saves });
    const own = [...this.removed].filter(([file]) => file.startsWith(key('')));
    // WHY: files that one save removes have the same time, and any of them may go first.
    const past = own.filter(
      ([file, { save }]) =>
        own.filter(([other, since]) => other !== file && since.save >= save).length >= this.kept,
    );
    for (const [file] of past) this.pastLimit.add(file);
    return { back, past: past.length };
  }

  /**
   * Tells whether the service may have lost what a form names.
   * @param path - The path in the form.
   * @param activity - The form's activity.
   */
  mayBeGone(path: string, activity: string): boolean {
    if (path.endsWith('#tmp')) return (this.uploads.get(path.slice(0, -4)) ?? 0) > 12;
    const isPasted = path.startsWith('../');
    const file = isPasted ? path.slice(3) : `${activity}/${path}`;
    return this.pastLimit.has(file) || (isPasted && (this.removed.get(file)?.hours ?? 0) >= 24);
  }
}
