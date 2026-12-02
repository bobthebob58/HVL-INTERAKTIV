/**
 * Tests the link between a field of H5P's editor and its message when the field has several inputs and one message
 * box (src/editorErrorLinks.js, D-191), in a simulated document (jsdom) on markup as H5P writes it: H5PEditor.Duration's
 * «From – To» (on every Interactive Video interaction) and Core's `dimensions`. H5P does not say which input its
 * message is about, so each input points at the message and none is marked invalid; a field with one input is linked
 * and marked as before (./editorErrorLinks.test.ts).
 *
 * Spec: UD-013
 */
import { describe, expect, it } from 'vitest';
import { openRepairDocument, repairScript } from './support/repairDocument.js';

const SCRIPT = repairScript('editorErrorLinks.js');
/** `createText(value, 15, 'From', id, descriptionId) + ' - ' + createText(value, 15, 'To', undefined, descriptionId)`. */
const EDITOR = `<div class="h5p-editor h5peditor">
  <div class="field field-name-duration duration"><label class="h5peditor-label-wrapper" for="from"><span class="h5peditor-label">Vis</span></label><div class="h5peditor-field-description" id="when">Når ho skal visast</div><input type="text" id="from" class="h5peditor-text" placeholder="From" aria-describedby="when"> - <input type="text" id="to" class="h5peditor-text" placeholder="To" aria-describedby="when"><div class="h5p-errors" id="durationBox"></div></div>
  <div class="field field-name-size dimensions"><label class="h5peditor-label-wrapper" for="width"><span class="h5peditor-label">Storleik</span></label><input type="text" id="width" class="h5peditor-text" placeholder="Breidde"> x <input type="text" id="height" class="h5peditor-text" placeholder="Høgde"><div class="h5p-errors" id="sizeBox"></div></div>
  <div class="field field-name-title text"><label class="h5peditor-label-wrapper" for="title"><span class="h5peditor-label">Tittel</span></label><input type="text" id="title"><div class="h5p-errors" id="titleBox"></div></div>
</div>`;
const WRONG = '<p>"Vis" er ikkje eit gyldig tidspunkt.</p>';

function openEditor() {
  const opened = openRepairDocument(SCRIPT, EDITOR);
  const { $, attr, settle } = opened;
  const write = async (box: string, html: string) => {
    $(box).innerHTML = html;
    await settle();
  };
  const link = (control: string) => [attr(control, 'aria-describedby'), attr(control, 'aria-invalid')];
  return { ...opened, write, link };
}

describe('[UD-013] a field with several inputs and one message', () => {
  it('[UD-013] each input points at the message after H5P’s description, and none is called invalid', async () => {
    // Arrange
    const { write, link } = openEditor();
    // Act
    await write('#durationBox', WRONG);
    const failing = [link('#from'), link('#to')];
    await write('#durationBox', '');
    // Assert
    expect(failing).toEqual([
      ['when durationBox', null],
      ['when durationBox', null],
    ]);
    expect([link('#from'), link('#to')]).toEqual([
      ['when', null],
      ['when', null],
    ]);
  });

  it('[UD-013] a field whose inputs have no description gets the message alone, and loses the attribute after', async () => {
    // Arrange
    const { write, link } = openEditor();
    // Act
    await write('#sizeBox', WRONG);
    const failing = [link('#width'), link('#height')];
    await write('#sizeBox', '');
    // Assert
    expect(failing).toEqual([
      ['sizeBox', null],
      ['sizeBox', null],
    ]);
    expect([link('#width'), link('#height')]).toEqual([
      [null, null],
      [null, null],
    ]);
  });

  it('[UD-013] an aria-invalid H5P set on one input itself stays, and a one-input field is still marked', async () => {
    // Arrange
    const { write, link, $ } = openEditor();
    $('#to').setAttribute('aria-invalid', 'true');
    // Act
    await write('#durationBox', WRONG);
    await write('#titleBox', WRONG);
    const failing = [link('#from'), link('#to'), link('#title')];
    await write('#durationBox', '');
    // Assert
    expect(failing).toEqual([
      ['when durationBox', null],
      ['when durationBox', 'true'],
      ['titleBox', 'true'],
    ]);
    expect(link('#to')).toEqual(['when', 'true']);
  });

  it('[UD-013] when H5P takes one input away, the field is linked as a field with one input', async () => {
    // Arrange
    const { write, link, $, settle } = openEditor();
    await write('#sizeBox', WRONG);
    // Act
    $('#height').remove();
    await settle();
    // Assert
    expect(link('#width')).toEqual(['sizeBox', 'true']);
  });
});
