'use client'

import type { Editor } from '@tiptap/react'
import { useEditorState } from '@tiptap/react'
import {
  Bold,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Underline,
  Undo2,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

type ToolbarButtonProps = {
  label: string
  shortcut?: string
  active?: boolean
  disabled?: boolean
  onPress: () => void
  children: ReactNode
}

function ToolbarButton({ label, shortcut, active, disabled, onPress, children }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      title={shortcut ? `${label} (${shortcut})` : label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onPress}
      className={cn(
        'inline-flex size-8 shrink-0 items-center justify-center rounded-md transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40',
        active ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
      )}
    >
      {children}
    </button>
  )
}

function Divider() {
  return <span className="mx-1 h-5 w-px shrink-0 bg-border" aria-hidden="true" />
}

export function EditorToolbar({ editor }: { editor: Editor | null }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => {
      if (!current) return null
      return {
        bold: current.isActive('bold'),
        italic: current.isActive('italic'),
        underline: current.isActive('underline'),
        h1: current.isActive('heading', { level: 1 }),
        h2: current.isActive('heading', { level: 2 }),
        h3: current.isActive('heading', { level: 3 }),
        bulletList: current.isActive('bulletList'),
        orderedList: current.isActive('orderedList'),
        blockquote: current.isActive('blockquote'),
        canUndo: current.can().undo(),
        canRedo: current.can().redo(),
      }
    },
  })

  return (
    <div
      role="toolbar"
      aria-label="Text formatting"
      aria-controls="document-content"
      className="flex max-w-full items-center gap-0.5 overflow-x-auto rounded-lg border border-border bg-background/70 p-1 sm:inline-flex sm:flex-wrap sm:overflow-visible"
    >
      <ToolbarButton
        label="Bold"
        shortcut="⌘B / Ctrl+B"
        active={state?.bold}
        disabled={!editor}
        onPress={() => editor?.chain().focus().toggleBold().run()}
      >
        <Bold className="size-4" aria-hidden="true" />
      </ToolbarButton>
      <ToolbarButton
        label="Italic"
        shortcut="⌘I / Ctrl+I"
        active={state?.italic}
        disabled={!editor}
        onPress={() => editor?.chain().focus().toggleItalic().run()}
      >
        <Italic className="size-4" aria-hidden="true" />
      </ToolbarButton>
      <ToolbarButton
        label="Underline"
        shortcut="⌘U / Ctrl+U"
        active={state?.underline}
        disabled={!editor}
        onPress={() => editor?.chain().focus().toggleUnderline().run()}
      >
        <Underline className="size-4" aria-hidden="true" />
      </ToolbarButton>

      <Divider />

      <ToolbarButton
        label="Heading 1"
        active={state?.h1}
        disabled={!editor}
        onPress={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}
      >
        <Heading1 className="size-4" aria-hidden="true" />
      </ToolbarButton>
      <ToolbarButton
        label="Heading 2"
        active={state?.h2}
        disabled={!editor}
        onPress={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
      >
        <Heading2 className="size-4" aria-hidden="true" />
      </ToolbarButton>
      <ToolbarButton
        label="Heading 3"
        active={state?.h3}
        disabled={!editor}
        onPress={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
      >
        <Heading3 className="size-4" aria-hidden="true" />
      </ToolbarButton>

      <Divider />

      <ToolbarButton
        label="Bulleted list"
        active={state?.bulletList}
        disabled={!editor}
        onPress={() => editor?.chain().focus().toggleBulletList().run()}
      >
        <List className="size-4" aria-hidden="true" />
      </ToolbarButton>
      <ToolbarButton
        label="Numbered list"
        active={state?.orderedList}
        disabled={!editor}
        onPress={() => editor?.chain().focus().toggleOrderedList().run()}
      >
        <ListOrdered className="size-4" aria-hidden="true" />
      </ToolbarButton>
      <ToolbarButton
        label="Quote"
        active={state?.blockquote}
        disabled={!editor}
        onPress={() => editor?.chain().focus().toggleBlockquote().run()}
      >
        <Quote className="size-4" aria-hidden="true" />
      </ToolbarButton>

      <Divider />

      <ToolbarButton
        label="Undo"
        shortcut="⌘Z / Ctrl+Z"
        disabled={!editor || !state?.canUndo}
        onPress={() => editor?.chain().focus().undo().run()}
      >
        <Undo2 className="size-4" aria-hidden="true" />
      </ToolbarButton>
      <ToolbarButton
        label="Redo"
        shortcut="⇧⌘Z / Ctrl+Shift+Z"
        disabled={!editor || !state?.canRedo}
        onPress={() => editor?.chain().focus().redo().run()}
      >
        <Redo2 className="size-4" aria-hidden="true" />
      </ToolbarButton>
    </div>
  )
}
