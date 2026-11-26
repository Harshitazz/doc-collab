import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Highlighter,
  Italic,
  Link2,
  List,
  ListOrdered,
  MessageSquare,
  Redo2,
  Underline,
  Undo2,
} from "lucide-react";
import { ToolbarButton } from "./ToolbarButton.jsx";

export function EditorRibbon({ readOnly, onExecute, onBlockStyle, onNewComment }) {
  const run = (command, value) => onExecute(command, value);
  return (
    <div className="editor-toolbar">
      <div className="toolbar-group">
        <ToolbarButton disabled={readOnly} label="Undo" onClick={() => run("undo")}><Undo2 size={16} /></ToolbarButton>
        <ToolbarButton disabled={readOnly} label="Redo" onClick={() => run("redo")}><Redo2 size={16} /></ToolbarButton>
      </div>
      <div className="toolbar-divider" />
      <div className="toolbar-group">
        <select className="style-select" defaultValue="Normal" disabled={readOnly} onChange={(event) => onBlockStyle(event.target.value)}>
          <option>Normal</option><option>Heading 1</option><option>Heading 2</option><option>Quote</option>
        </select>
        <select className="font-select" defaultValue="Calibri" disabled={readOnly} onChange={(event) => run("fontName", event.target.value)}>
          <option>Calibri</option><option>Arial</option><option>Georgia</option><option>Consolas</option>
        </select>
        <select className="font-size" defaultValue="16" disabled={readOnly} onChange={(event) => run("fontSize", ({ 14: "3", 16: "3", 18: "4", 24: "5" })[event.target.value])}>
          <option>14</option><option>16</option><option>18</option><option>24</option>
        </select>
      </div>
      <div className="toolbar-divider" />
      <div className="toolbar-group">
        <ToolbarButton disabled={readOnly} label="Bold" onClick={() => run("bold")}><Bold size={16} /></ToolbarButton>
        <ToolbarButton disabled={readOnly} label="Italic" onClick={() => run("italic")}><Italic size={16} /></ToolbarButton>
        <ToolbarButton disabled={readOnly} label="Underline" onClick={() => run("underline")}><Underline size={16} /></ToolbarButton>
        <ToolbarButton disabled={readOnly} label="Highlight" onClick={() => run("hiliteColor", "#fff2a8")}><Highlighter size={16} /></ToolbarButton>
        <ToolbarButton disabled={readOnly} label="Add link" onClick={() => run("createLink", window.prompt("Link URL") || "")}><Link2 size={16} /></ToolbarButton>
      </div>
      <div className="toolbar-divider" />
      <div className="toolbar-group">
        <ToolbarButton disabled={readOnly} label="Align left" onClick={() => run("justifyLeft")}><AlignLeft size={16} /></ToolbarButton>
        <ToolbarButton disabled={readOnly} label="Align center" onClick={() => run("justifyCenter")}><AlignCenter size={16} /></ToolbarButton>
        <ToolbarButton disabled={readOnly} label="Align right" onClick={() => run("justifyRight")}><AlignRight size={16} /></ToolbarButton>
        <ToolbarButton disabled={readOnly} label="Bullet list" onClick={() => run("insertUnorderedList")}><List size={16} /></ToolbarButton>
        <ToolbarButton disabled={readOnly} label="Numbered list" onClick={() => run("insertOrderedList")}><ListOrdered size={16} /></ToolbarButton>
      </div>
      <div className="toolbar-spacer" />
      <button className="ribbon-comment" onClick={onNewComment} type="button"><MessageSquare size={15} /> New comment</button>
    </div>
  );
}
