import { SaveNotice, useSaveNotice } from '../ui/SaveNotice.tsx'
import './interior.css'
import { useId, useRef } from 'react'
import { Check, PackagePlus } from 'lucide-react'
import type { useRoomEditor } from './useRoomEditor.ts'
import { PanelAction, PanelFooter } from '../ui/CatalogUI.tsx'

export function InteriorFooter({ editor, pending, canCollect, onCollect }: {
  editor: Pick<ReturnType<typeof useRoomEditor>, 'save' | 'saveStatus'>; pending: boolean; canCollect: boolean; onCollect: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const questionId = useId()
  const { notice, notify } = useSaveNotice()
  function save() { notify(editor.save()) }
  return <PanelFooter className="interior-footer">
    <SaveNotice notice={notice} className="interior-save-status" />
    <PanelAction className="interior-save" onAction={save} disabled={pending || editor.saveStatus === 'saving'}>
      <Check size={17} aria-hidden="true" />Сохранить
    </PanelAction>
    <PanelAction variant="secondary" className="interior-collect" disabled={!canCollect} onAction={() => dialog.current?.showModal()}>
      <PackagePlus size={16} aria-hidden="true" />Убрать все в инвентарь
    </PanelAction>
    <dialog ref={dialog} className="interior-confirm" aria-labelledby={questionId} onKeyDown={event => event.stopPropagation()}>
      <h2 id={questionId}>Убрать все предметы из комнаты в инвентарь?</h2>
      <div className="interior-confirm-actions">
        <PanelAction variant="secondary" className="interior-collect" autoFocus onAction={() => dialog.current?.close()}>Отмена</PanelAction>
        <PanelAction className="interior-save" onAction={() => { dialog.current?.close(); onCollect() }}>Убрать все</PanelAction>
      </div>
    </dialog>
  </PanelFooter>
}
