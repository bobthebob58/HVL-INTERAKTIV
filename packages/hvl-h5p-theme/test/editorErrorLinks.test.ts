/**
 * Tests for the script that links each field of H5P's editor to its message while the message shows
 * (src/editorErrorLinks.js, D-165), in a simulated document (jsdom) on markup as H5P's `createFieldMarkup` and its
 * fields write it: the control the field's label names, a tick box inside its label, a choice list, a rich-text field
 * before and while CKEditor runs (also after CKEditor's view strips the attributes), a field inside a group, and a
 * file field H5P rebuilds. The control points at the box after H5P's link to the description and is marked invalid
 * while the box holds a message, and loses both when the box empties or is removed; a value H5P set itself stays; a
 * list's message and one that belongs to no field are left; nothing goes inside a box. Real
 * H5P in Chromium: apps/server/test/h5p/editorErrorLinks.browser.int.test.ts.
 *
 * Spec: UD-013
 */
import { describe, expect, it } from 'vitest';
import { codeOf, openRepairDocument, repairScript } from './support/repairDocument.js';

const SCRIPT = repairScript('editorErrorLinks.js');
const label = (id: string, text: string) =>
  `<label class="h5peditor-label-wrapper" for="${id}"><span class="h5peditor-label h5peditor-required">${text}</span></label>`;
/** Fields as H5P writes them, each box the last child of its field (`wrapFieldMarkup`). */
const EDITOR = `<div class="h5p-editor h5peditor">
  <div class="field field-name-title text">${label('title', 'Tittel')}<div class="h5peditor-field-description" id="title-description">Kort tittel</div><input id="title" aria-describedby="title-description"><div class="h5p-errors" id="titleBox"></div></div>
  <div class="field field-name-show boolean"><label class="h5peditor-label"><input type="checkbox" id="show"> Vis</label><div class="h5p-errors" id="showBox"></div></div>
  <div class="field field-name-mode select">${label('mode', 'Modus')}<select id="mode"><option>A</option></select><div class="h5p-errors" id="modeBox"></div></div>
  <div class="field field-name-question html">${label('question', 'Spørsmål')}<div id="question" class="ckeditor" tabindex="0" contenteditable="true"></div><div class="h5p-errors" id="questionBox"></div></div>
  <div class="field field-name-hotspot group"><div class="title">Punkt</div><div class="content"><div class="field field-name-header text">${label('header', 'Overskrift')}<input id="header"><div class="h5p-errors" id="headerBox"></div></div></div><div class="h5p-errors" id="groupBox"></div></div>
  <div class="field field-name-image image">${label('image', 'Bilete')}<div class="file"><a href="#" id="image" class="add">Legg til</a></div><div class="h5p-errors" id="imageBox"></div></div>
  <div class="field field-name-answers list"><div class="h5peditor-widget-wrapper"><ul class="h5p-ul" id="answers"></ul><div class="h5p-errors" id="answersBox"></div></div></div>
  <div class="libwrap errors" id="library"></div>
</div>`;
const MESSAGE = '<p>"Tittel" er påkravd og må ha ein verdi.</p>';

function openEditor() {
  const opened = openRepairDocument(SCRIPT, EDITOR);
  const { $, attr, settle } = opened;
  /** Writes a message into a box, as H5P's `createError`, and lets the script run. */
  const fail = async (box: string) => {
    $(box).innerHTML = MESSAGE;
    await settle();
  };
  /** Empties a box, as H5P does when the field is right again. */
  const fix = async (box: string) => {
    $(box).innerHTML = '';
    await settle();
  };
  const link = (control: string) => [attr(control, 'aria-describedby'), attr(control, 'aria-invalid')];
  return { ...opened, fail, fix, link };
}

describe('[UD-013] the script that links each field of H5P’s editor to its message', () => {
  it('[UD-013] points the field’s control at its message after H5P’s description, marked invalid, until it is right', async () => {
    // Arrange
    const { fail, fix, link, attr } = openEditor();
    const before = link('#title');
    // Act
    await fail('#titleBox');
    const failing = link('#title');
    await fix('#titleBox');
    // Assert
    expect(before).toEqual(['title-description', null]);
    expect(attr('#titleBox', 'id')).toBe('titleBox');
    expect(failing).toEqual(['title-description titleBox', 'true']);
    expect(link('#title')).toEqual(['title-description', null]);
  });

  it.each([
    ['a tick box inside its label', '#showBox', '#show'],
    ['a choice list its label names', '#modeBox', '#mode'],
    ['a rich-text field before CKEditor starts', '#questionBox', '#question'],
    ['a field inside a group, not the group', '#headerBox', '#header'],
  ])('[UD-013] links %s', async (_case, box, control) => {
    // Arrange
    const { fail, link, $ } = openEditor();
    // Act
    await fail(box);
    // Assert
    expect(link(control)).toEqual([$(box).id, 'true']);
  });

  it('[UD-013] gives a box H5P wrote without an id one of its own, and links a group’s message to no inner field', async () => {
    // Arrange: H5P's boxes have no id; a group has no control of its own
    const { fail, link, $ } = openEditor();
    $('#modeBox').removeAttribute('id');
    // Act
    await fail('.field-name-mode > .h5p-errors');
    await fail('#groupBox');
    // Assert
    const id = $('.field-name-mode > .h5p-errors').id;
    expect(id).toMatch(/^hvl-editor-error-\d+$/);
    expect(link('#mode')).toEqual([id, 'true']);
    expect(link('#header')).toEqual([null, null]);
  });

  it('[UD-013] links CKEditor’s editable area while it runs, and H5P’s own element again once CKEditor stops', async () => {
    // Arrange
    const { fail, link, $, settle } = openEditor();
    await fail('#questionBox');
    // Act: CKEditor 5 hides H5P's element and adds its editable area after it; destroyed, it removes the area again
    $('#question').insertAdjacentHTML(
      'afterend',
      '<div class="ck ck-editor"><div class="ck-editor__editable" role="textbox" id="area"></div></div>',
    );
    await settle();
    const running = [link('#area'), link('#question')];
    // CKEditor's view removes every attribute it does not hold whenever the area's own attributes change (focus)
    for (const name of ['aria-describedby', 'aria-invalid', 'data-hvl-invalid'])
      $('#area').removeAttribute(name);
    await settle();
    const refocused = link('#area');
    $('.ck-editor').remove();
    await settle();
    // Assert
    expect(running).toEqual([
      ['questionBox', 'true'],
      [null, null],
    ]);
    expect(refocused).toEqual(['questionBox', 'true']);
    expect(link('#question')).toEqual(['questionBox', 'true']);
  });

  it('[UD-013] links a file field again after H5P rebuilds its control', async () => {
    // Arrange
    const { fail, link, $, settle } = openEditor();
    await fail('#imageBox');
    // Act: H5P's addFile writes the control anew with `$file.html(...)`
    $('.field-name-image .file').innerHTML = '<a href="#" id="image" class="thumbnail">Byt</a>';
    await settle();
    // Assert
    expect(link('#image')).toEqual(['imageBox', 'true']);
  });

  it('[UD-013] leaves an aria-invalid H5P set itself, and the messages that belong to no single control', async () => {
    // Arrange
    const { fail, fix, link, document, settle } = openEditor();
    document.getElementById('mode')!.setAttribute('aria-invalid', 'true');
    // Act: a list's message sits in its widget wrapper; the unknown-library message outside any field
    await fail('#modeBox');
    await fix('#modeBox');
    await fail('#answersBox');
    document.getElementById('library')!.textContent = 'Ukjent innhaldstype.';
    await settle();
    // Assert
    expect(link('#mode')).toEqual([null, 'true']);
    expect(link('#answers')).toEqual([null, null]);
    expect(
      document.querySelectorAll('[aria-describedby~="answersBox"], [aria-describedby~="library"]'),
    ).toHaveLength(0);
  });

  it('[UD-013] unlinks a control whose message box is removed while the control stays', async () => {
    // Arrange
    const { fail, link, $, settle } = openEditor();
    await fail('#titleBox');
    // Act
    $('#titleBox').remove();
    await settle();
    // Assert
    expect(link('#title')).toEqual(['title-description', null]);
  });

  it('[UD-013] adds nothing inside a box, still works when loaded twice, and the code adds no node', async () => {
    // Arrange
    const { window, fail, fix, $, link } = openEditor();
    // Act
    window.eval(SCRIPT);
    await fail('#titleBox');
    const withMessage = $('#titleBox').innerHTML;
    await fix('#titleBox');
    // Assert
    expect(withMessage).toBe(MESSAGE);
    expect([$('#titleBox').children.length, link('#title')]).toEqual([0, ['title-description', null]]);
    expect(codeOf(SCRIPT)).not.toMatch(/innerHTML|insertAdjacent|appendChild|insertBefore|createElement/);
    expect(codeOf(SCRIPT)).not.toMatch(/\.remove\(\)|\.append\(|textContent\s*=|\beval\s*\(|new Function/);
  });
});
