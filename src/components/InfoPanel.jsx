import { useEffect, useRef, useState } from 'react'
import useStore from '../store/useStore'
import { bones, getBoneById, boneCategories } from '../data/boneData'
import { getBoneMeta } from '../data/boneAnatomyMeta'
import { getVerifiedFmaId } from '../data/bp3dManifest'
import { getPinsForBone } from '../data/osteologyPins'
import { getNeurovascularLink } from '../data/neurovascularLinks'
import { getAttachedBoneIdsForMuscle, getMuscleAttachments } from '../data/muscleAttachments'
import {
  formatBoneStudyMarkdown,
  formatExtraStudyMarkdown,
  formatMultiStudyMarkdown,
  getBoneClinicalProfile,
  getExtraClinicalProfile,
  getMultiClinicalProfile,
} from '../data/clinicalAtlasData'
import { ANATOMY_SYSTEMS } from '../data/multiSystemCatalog'
import { EAR_OSSICLE_IDS, ESTIMATED_BONE_IDS, getPairedBoneId } from '../utils/meshBoneMap'

const ALL_BONE_IDS = new Set(bones.map((b) => b.id))
const EAR_OSSICLE_SET = new Set(EAR_OSSICLE_IDS)

export default function InfoPanel({ locale = 'zh' }) {
  const isZh = locale !== 'en'
  const modelMode = useStore((s) => s.modelMode)
  const selectedBone = useStore((s) => s.selectedBone)
  const selectedExtra = useStore((s) => s.selectedExtra)
  const selectedMultiPart = useStore((s) => s.selectedMultiPart)
  const multiParts = useStore((s) => s.multiParts)
  const infoPanelOpen = useStore((s) => s.infoPanelOpen)
  const viewMode = useStore((s) => s.viewMode)
  const showArticulations = useStore((s) => s.showArticulations)
  const showPins = useStore((s) => s.showPins)
  const setViewMode = useStore((s) => s.setViewMode)
  const toggleShowArticulations = useStore((s) => s.toggleShowArticulations)
  const toggleShowPins = useStore((s) => s.toggleShowPins)
  const setSelectedPinId = useStore((s) => s.setSelectedPinId)
  const hideBone = useStore((s) => s.hideBone)
  const hideMultiPart = useStore((s) => s.hideMultiPart)
  const selectMultiPart = useStore((s) => s.selectMultiPart)
  const focusMultiPart = useStore((s) => s.focusMultiPart)
  const focusBone = useStore((s) => s.focusBone)
  const jumpToMultiMuscle = useStore((s) => s.jumpToMultiMuscle)
  const jumpToSkeletonBone = useStore((s) => s.jumpToSkeletonBone)
  const boneNotes = useStore((s) => s.boneNotes)
  const setBoneNote = useStore((s) => s.setBoneNote)
  const noteFocusSeq = useStore((s) => s.noteFocusSeq)
  const noteInputRef = useRef(null)
  const [copiedMsg, setCopiedMsg] = useState('')

  const copyMarkdown = async (md) => {
    try {
      await navigator.clipboard.writeText(md)
      setCopiedMsg(isZh ? '已复制摘要' : 'Copied')
    } catch {
      setCopiedMsg(isZh ? '复制失败' : 'Copy failed')
    }
    setTimeout(() => setCopiedMsg(''), 1800)
  }
  const lastNoteSeqRef = useRef(noteFocusSeq)

  useEffect(() => {
    if (noteFocusSeq === lastNoteSeqRef.current) return
    lastNoteSeqRef.current = noteFocusSeq
    if (noteInputRef.current) {
      noteInputRef.current.scrollIntoView({ block: 'center', behavior: 'smooth' })
      noteInputRef.current.focus()
    }
  }, [noteFocusSeq, selectedBone])

  // 多系统男/女模型结构详情
  if (modelMode === 'male' || modelMode === 'female') {
    if (!selectedMultiPart) {
      return (
        <div id="skeleton-info-panel" className={`info-panel collapsed ${infoPanelOpen ? 'open' : ''}`}>
          <div className="info-placeholder">
            <div className="info-icon">🫀</div>
            <h3>{isZh ? '点击任意解剖结构查看详情' : 'Click any structure for details'}</h3>
            <p>
              {isZh
                ? `当前模型：${modelMode === 'female' ? '女性全系统' : '男性全系统'}`
                : `Model: ${modelMode === 'female' ? 'Female Multi-System' : 'Male Multi-System'}`}
              <br />
              {isZh ? '数据来源：BodyParts3D 4.0 / HRA（CC BY 4.0）' : 'Source: BodyParts3D 4.0 / HRA (CC BY 4.0)'}
              <br />
              {isZh ? '左侧可调节显隐与透明度，支持单击逐层隐藏' : 'Toggle systems on the left or hide structures layer by layer'}
            </p>
          </div>
        </div>
      )
    }

    const nv = getNeurovascularLink(selectedMultiPart.key)
    const sysLabel = isZh
      ? selectedMultiPart.systemName
      : (ANATOMY_SYSTEMS.find((s) => s.id === selectedMultiPart.system)?.nameEn || selectedMultiPart.systemName)
    const linkedParts = nv
      ? nv.relatedKeys
        .map((k) => multiParts.find((p) => p.key === k || p.key.toLowerCase().replace(/\s+/g, '_') === k))
        .filter(Boolean)
      : []
    const attachedBones = getAttachedBoneIdsForMuscle(selectedMultiPart.key)
      .map((id) => getBoneById(id))
      .filter(Boolean)

    return (
      <div id="skeleton-info-panel" className={`info-panel ${infoPanelOpen ? 'open' : ''}`}>
        <div className="info-header">
          <span className="info-category-badge">{sysLabel}</span>
          <span className="info-mesh-badge mesh">CC BY 4.0</span>
        </div>
        <h2 className="info-bone-name-zh">{isZh ? selectedMultiPart.nameZh : selectedMultiPart.nameEn}</h2>
        <p className="info-bone-name-en">{isZh ? selectedMultiPart.nameEn : selectedMultiPart.nameZh}</p>

        <div className="info-actions">
          <button
            type="button"
            className="info-action-btn"
            onClick={() => focusMultiPart(selectedMultiPart)}
            title={isZh ? '飞向并居中观察该解剖结构' : 'Focus camera on structure'}
          >
            {isZh ? '定位视角' : 'Focus'}
          </button>
          <button
            type="button"
            className={`info-action-btn ${viewMode === 'isolate' ? 'active' : ''}`}
            onClick={() => setViewMode(viewMode === 'isolate' ? 'normal' : 'isolate')}
            title={isZh ? '360° 单独隔离观察该结构' : 'Isolate selected structure'}
          >
            {isZh ? (viewMode === 'isolate' ? '退出隔离' : '隔离结构') : (viewMode === 'isolate' ? 'Unisolate' : 'Isolate')}
          </button>
          <button
            type="button"
            className={`info-action-btn ${viewMode === 'ghost' ? 'active' : ''}`}
            onClick={() => setViewMode(viewMode === 'ghost' ? 'normal' : 'ghost')}
            title={isZh ? '半透明虚化周围其他器官与骨骼' : 'Ghost surrounding structures'}
          >
            {isZh ? (viewMode === 'ghost' ? '关闭透视' : '透视周围') : (viewMode === 'ghost' ? 'Solid' : 'Ghost')}
          </button>
          <button
            type="button"
            className="info-action-btn"
            onClick={() => hideMultiPart(selectedMultiPart.key)}
            title={isZh ? '剥离隐藏当前结构（支持 Ctrl/Cmd+Z 撤销）' : 'Hide this structure (Ctrl/Cmd+Z to undo)'}
          >
            {isZh ? '隐藏剥离' : 'Hide layer'}
          </button>
          <button
            type="button"
            className="info-action-btn"
            onClick={() => copyMarkdown(formatMultiStudyMarkdown({
              part: selectedMultiPart,
              nv,
              mc: getMultiClinicalProfile(selectedMultiPart.key),
              isZh,
            }))}
            title={isZh ? '复制 Markdown 学习摘要（可粘贴至 Obsidian/Notion）' : 'Copy Markdown summary'}
          >
            {copiedMsg || (isZh ? '复制摘要' : 'Copy MD')}
          </button>
        </div>

        {nv && (
          <>
            <div className="info-section">
              <h4>{isZh ? '神经支配' : 'Innervation'}</h4>
              <p>{isZh ? nv.nerveZh : nv.nerveEn}</p>
            </div>
            <div className="info-section">
              <h4>{isZh ? '主要血供' : 'Blood Supply'}</h4>
              <p>{isZh ? nv.arteryZh : nv.arteryEn}</p>
            </div>
            <div className="info-section info-clinical">
              <h4>{isZh ? '主要功能' : 'Primary Action / Function'}</h4>
              <p>{isZh ? nv.actionZh : nv.actionEn}</p>
            </div>
          </>
        )}

        {(() => {
          const mc = getMultiClinicalProfile(selectedMultiPart.key)
          if (!mc) return null
          return (
            <div className="info-section info-clinician-card">
              <h4>{isZh ? `临床与影像要点 · ${mc.titleZh}` : `Clinical & Imaging · ${mc.titleEn}`}</h4>
              <p>{isZh ? mc.bodyZh : mc.bodyEn}</p>
            </div>
          )
        })()}

        {linkedParts.length > 0 && (
          <div className="info-section">
            <h4>{isZh ? `关联结构 (${linkedParts.length})` : `Linked Structures (${linkedParts.length})`}</h4>
            <div className="info-chip-list">
              {linkedParts.map((lp) => (
                <button
                  key={lp.key}
                  type="button"
                  className="info-link-chip"
                  onClick={() => selectMultiPart(lp)}
                >
                  {isZh ? lp.nameZh : lp.nameEn}
                </button>
              ))}
            </div>
          </div>
        )}

        {attachedBones.length > 0 && (
          <div className="info-section">
            <h4>{isZh ? `附着骨骼 · 跳转 3D 骨骼 (${attachedBones.length})` : `Attached Bones · Jump to Skeleton (${attachedBones.length})`}</h4>
            <div className="info-chip-list">
              {attachedBones.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  className="info-link-chip attach-origin"
                  onClick={() => jumpToSkeletonBone(b.id)}
                >
                  🦴 {isZh ? b.nameZh : b.nameEn}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="info-section">
          <h4>{isZh ? '结构键名' : 'Structure Key'}</h4>
          <p className="info-id">{selectedMultiPart.key}</p>
        </div>
        <div className="info-section">
          <h4>{isZh ? '模型与许可说明' : 'Source & License'}</h4>
          <p>
            {isZh
              ? '来自开源项目 open-anatomy-3d（基于 BodyParts3D 4.0 © DBCLS 与 HuBMAP HRA，CC BY 4.0），仅供解剖教学与可视化参考。'
              : 'From open-anatomy-3d (BodyParts3D 4.0 © DBCLS & HuBMAP HRA, CC BY 4.0) for educational reference.'}
          </p>
        </div>
      </div>
    )
  }

  // BP3D 椎间盘 / 肋软骨 / 足底籽骨详情
  if (selectedExtra) {
    const kindLabel = isZh
      ? ({ disc: '椎间盘', cartilage: '肋软骨', sesamoid: '籽骨' }[selectedExtra.kind] || '附属结构')
      : ({ disc: 'Intervertebral Disc', cartilage: 'Costal Cartilage', sesamoid: 'Sesamoid' }[selectedExtra.kind] || 'Accessory')
    const ecp = getExtraClinicalProfile(selectedExtra)
    const adjBones = (ecp?.adjacentBoneIds || []).map((id) => getBoneById(id)).filter(Boolean)
    return (
      <div id="skeleton-info-panel" className={`info-panel ${infoPanelOpen ? 'open' : ''}`}>
        <div className="info-header">
          <span className="info-category-badge">{kindLabel}</span>
          <span className="info-mesh-badge mesh">{isZh ? '独立 3D 网格' : '3D Mesh'}</span>
        </div>
        <h2 className="info-bone-name-zh">{isZh ? selectedExtra.nameZh : selectedExtra.nameEn}</h2>
        <p className="info-bone-name-en">{isZh ? selectedExtra.nameEn : selectedExtra.nameZh}</p>
        {selectedExtra.fma && (
          <p className="info-bone-name-latin">FMA · {selectedExtra.fma}</p>
        )}
        <div className="info-actions">
          <button
            type="button"
            className="info-action-btn"
            onClick={() => copyMarkdown(formatExtraStudyMarkdown({ extra: selectedExtra, ecp, isZh }))}
            title={isZh ? '复制 Markdown 临床摘要' : 'Copy Markdown clinical summary'}
          >
            {copiedMsg || (isZh ? '复制摘要' : 'Copy MD')}
          </button>
        </div>
        <div className="info-section">
          <h4>{isZh ? '位置与功能' : 'Description'}</h4>
          <p>{isZh ? selectedExtra.descriptionZh : selectedExtra.descriptionEn}</p>
        </div>
        {ecp && (
          <div className="info-section info-clinician-card">
            <h4>{isZh ? `临床诊疗速查 · ${ecp.titleZh}` : `Clinical Reference · ${ecp.titleEn}`}</h4>
            <div className="clinician-row">
              <span className="clinician-tag fx">{isZh ? '解剖/机制' : 'Mechanism'}</span>
              <p>{isZh ? ecp.mechanismZh : ecp.mechanismEn}</p>
            </div>
            <div className="clinician-row">
              <span className="clinician-tag risk">{isZh ? '受累体征' : 'Deficit / Sign'}</span>
              <p>{isZh ? ecp.deficitZh : ecp.deficitEn}</p>
            </div>
            <div className="clinician-row">
              <span className="clinician-tag exam">{isZh ? '诊疗警示' : 'Clinical Pearl'}</span>
              <p>{isZh ? ecp.redFlagZh : ecp.redFlagEn}</p>
            </div>
          </div>
        )}
        {adjBones.length > 0 && (
          <div className="info-section">
            <h4>{isZh ? `毗邻骨骼 (${adjBones.length})` : `Adjacent Bones (${adjBones.length})`}</h4>
            <div className="info-chip-list">
              {adjBones.map((nb) => (
                <button
                  key={nb.id}
                  type="button"
                  className="info-link-chip"
                  onClick={() => focusBone(nb.id)}
                >
                  {isZh ? nb.nameZh : nb.nameEn}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="info-section">
          <h4>{isZh ? '数据来源' : 'Source'}</h4>
          <p>BodyParts3D 3.0 © DBCLS (CC BY-SA 2.1 JP), via organui/skeleton-3d.</p>
        </div>
      </div>
    )
  }

  const bone = selectedBone ? getBoneById(selectedBone) : null
  const category = bone ? boneCategories.find((c) => c.id === bone.category) : null
  const meta = bone ? getBoneMeta(bone.id) : null
  const fmaId = bone ? getVerifiedFmaId(bone.id) : null
  const bonePins = bone ? getPinsForBone(bone.id, modelMode) : []
  const attachments = bone ? getMuscleAttachments(bone.id) : null
  const pairedId = bone ? getPairedBoneId(bone.id, ALL_BONE_IDS) : null
  const pairedBone = pairedId ? getBoneById(pairedId) : null
  const estimatedSet = modelMode === 'bp3d' ? EAR_OSSICLE_SET : ESTIMATED_BONE_IDS
  const isEstimated = bone ? estimatedSet.has(bone.id) : false
  const isIsolated = viewMode === 'isolate'
  const articulatingBones = meta
    ? meta.articulations.map((id) => getBoneById(id)).filter(Boolean)
    : []

  if (!bone) {
    return (
      <div id="skeleton-info-panel" className={`info-panel collapsed ${infoPanelOpen ? 'open' : ''}`}>
        <div className="info-placeholder">
          <div className="info-icon">🦴</div>
          <h3>{isZh ? '点击任意骨骼查看详情' : 'Click any bone for details'}</h3>
          <p>
            {isZh ? '左键旋转 · 滚轮缩放 · 右键平移' : 'Left drag rotate · Scroll zoom · Right drag pan'}
            <br />
            {isZh ? 'R 重置 · Esc 取消选中 · Cmd/Ctrl+Z 撤销' : 'R reset · Esc deselect · Cmd/Ctrl+Z undo'}
            <br />
            {isZh
              ? (modelMode === 'bp3d' ? '精细242：23 颅骨独立可选，含软骨/椎间盘' : '顶部可切换精细242与男女多系统模型')
              : (modelMode === 'bp3d' ? 'BP3D 242: all 23 skull bones & cartilage' : 'Switch models at top bar')}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div id="skeleton-info-panel" className={`info-panel ${infoPanelOpen ? 'open' : ''}`}>
      <div className="info-header">
        <span className="info-category-badge">
          {isZh ? (category?.name || bone.category) : (category?.nameEn || bone.category)}
          {isZh && meta?.subGroupName ? ` · ${meta.subGroupName}` : ''}
        </span>
        <span className={`info-mesh-badge ${isEstimated ? 'estimated' : 'mesh'}`}>
          {isZh ? (isEstimated ? '估算定位' : '独立 3D 网格') : (isEstimated ? 'Estimated' : '3D Mesh')}
        </span>
      </div>

      <h2 className="info-bone-name-zh">{isZh ? bone.nameZh : bone.nameEn}</h2>
      <p className="info-bone-name-en">{isZh ? bone.nameEn : bone.nameZh}</p>
      {(meta?.latinName || fmaId) && (
        <p className="info-bone-name-latin" title="Terminologia Anatomica 2 / BodyParts3D FMA">
          {meta?.latinName ? `TA2 · ${meta.latinName}` : ''}
          {fmaId ? ` · ${fmaId}` : ''}
        </p>
      )}

      <div className="info-actions">
        <button type="button" className="info-action-btn" onClick={() => focusBone(bone.id)} title={isZh ? '飞向并居中观察该骨骼' : 'Focus camera on bone'}>
          {isZh ? '定位视角' : 'Focus'}
        </button>
        <button
          type="button"
          className={`info-action-btn ${isIsolated ? 'active' : ''}`}
          onClick={() => setViewMode(isIsolated ? 'normal' : 'isolate')}
          title={isZh ? (isIsolated ? '恢复显示全部骨骼' : '仅保留当前骨骼') : 'Isolate selected bone'}
        >
          {isZh ? (isIsolated ? '退出隔离' : '隔离此骨') : (isIsolated ? 'Unisolate' : 'Isolate')}
        </button>
        <button
          type="button"
          className={`info-action-btn ${viewMode === 'ghost' ? 'active' : ''}`}
          onClick={() => setViewMode(viewMode === 'ghost' ? 'normal' : 'ghost')}
          title={isZh ? '半透明虚化周围其他骨骼' : 'Ghost surrounding bones'}
        >
          {isZh ? (viewMode === 'ghost' ? '关闭透视' : '透视周围') : (viewMode === 'ghost' ? 'Solid' : 'Ghost')}
        </button>
        <button
          type="button"
          className={`info-action-btn ${showArticulations ? 'active' : ''}`}
          onClick={toggleShowArticulations}
          title={isZh ? '浅金色联动高亮直接成关节的骨骼' : 'Highlight articulating neighbors'}
        >
          {isZh ? (showArticulations ? '关节联动 ✓' : '关节联动') : (showArticulations ? 'Joints ✓' : 'Joints')}
        </button>
        <button
          type="button"
          className="info-action-btn"
          onClick={() => hideBone(bone.id)}
          title={isZh ? '隐藏当前骨骼（支持 Ctrl/Cmd+Z 撤销）' : 'Hide bone (Ctrl/Cmd+Z to undo)'}
        >
          {isZh ? '隐藏此骨' : 'Hide'}
        </button>
        {pairedBone && (
          <button
            type="button"
            className="info-action-btn"
            onClick={() => focusBone(pairedBone.id)}
            title={isZh ? `切换至对侧：${pairedBone.nameZh}` : `Switch to ${pairedBone.nameEn}`}
          >
            {isZh ? `对侧：${pairedBone.nameZh.slice(0, 1)}` : `Flip ${pairedBone.id.endsWith('_l') ? 'L' : 'R'}`}
          </button>
        )}
        <button
          type="button"
          className="info-action-btn"
          onClick={() => copyMarkdown(formatBoneStudyMarkdown({
            bone,
            meta,
            fmaId,
            cp: getBoneClinicalProfile(bone.id),
            note: boneNotes[bone.id],
            isZh,
          }))}
          title={isZh ? '复制 Markdown 诊疗摘要（含 TA2/FMA/骨折/笔记）' : 'Copy Markdown clinical summary'}
        >
          {copiedMsg || (isZh ? '复制摘要' : 'Copy MD')}
        </button>
      </div>

      <div className="info-section">
        <h4>{isZh ? '位置与功能' : 'Overview'}</h4>
        <p>{isZh ? bone.descriptionZh : bone.descriptionEn}</p>
      </div>

      <div className="info-section info-note-section">
        <div className="info-note-head">
          <h4>{isZh ? '个人学习笔记' : 'Study Notes'}</h4>
          {boneNotes[bone.id] && (
            <button
              type="button"
              className="info-note-clear"
              onClick={() => setBoneNote(bone.id, '')}
            >
              {isZh ? '清空' : 'Clear'}
            </button>
          )}
        </div>
        <textarea
          ref={noteInputRef}
          className="info-note-input"
          rows={3}
          maxLength={2000}
          value={boneNotes[bone.id] || ''}
          onChange={(e) => setBoneNote(bone.id, e.target.value)}
          placeholder={isZh ? '记录易错点、口诀或临床关联（自动保存本地）...' : 'Jot down mnemonics or exam notes (auto-saved locally)...'}
          aria-label={isZh ? '个人学习笔记' : 'Study notes'}
        />
        <div className="info-note-foot">
          <span>{(boneNotes[bone.id] || '').length}/2000</span>
        </div>
      </div>

      {bonePins.length > 0 && (
        <div className="info-section">
          <h4>{isZh ? `3D 骨性标志点 (${bonePins.length})` : `3D Landmark Pins (${bonePins.length})`}</h4>
          <div className="info-chip-list">
            {bonePins.map((pin) => (
              <button
                key={pin.id}
                type="button"
                className="info-link-chip pin-chip"
                onClick={() => {
                  if (!showPins) toggleShowPins()
                  focusBone(bone.id)
                  setSelectedPinId(pin.id)
                }}
              >
                📍 {isZh ? pin.nameZh : pin.nameEn}
              </button>
            ))}
          </div>
        </div>
      )}

      {attachments && (attachments.origins.length > 0 || attachments.insertions.length > 0) && (
        <div className="info-section">
          <h4>{isZh ? '肌肉起止点（点击切换肌肉视图）' : 'Muscle Attachments (Jump to Muscle)'}</h4>
          {attachments.origins.length > 0 && (
            <div className="attach-group">
              <span className="attach-label origin">{isZh ? '起点 Origin' : 'Origin'}</span>
              <div className="info-chip-list">
                {attachments.origins.map((m) => (
                  <button
                    key={`o-${m.nameEn}`}
                    type="button"
                    className="info-link-chip attach-origin"
                    onClick={() => jumpToMultiMuscle(m.muscleKey)}
                    title={isZh ? '切换至多系统模型并高亮该肌群' : 'Open multi-system model & highlight muscle'}
                  >
                    {isZh ? m.nameZh : m.nameEn}
                  </button>
                ))}
              </div>
            </div>
          )}
          {attachments.insertions.length > 0 && (
            <div className="attach-group">
              <span className="attach-label insertion">{isZh ? '止点 Insertion' : 'Insertion'}</span>
              <div className="info-chip-list">
                {attachments.insertions.map((m) => (
                  <button
                    key={`i-${m.nameEn}`}
                    type="button"
                    className="info-link-chip attach-insertion"
                    onClick={() => jumpToMultiMuscle(m.muscleKey)}
                    title={isZh ? '切换至多系统模型并高亮该肌群' : 'Open multi-system model & highlight muscle'}
                  >
                    {isZh ? m.nameZh : m.nameEn}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {(isZh ? meta?.clinicalNote : meta?.clinicalNoteEn) && (
        <div className="info-section info-clinical">
          <h4>{isZh ? '临床要点' : 'Clinical Pearl'}</h4>
          <p>{isZh ? meta.clinicalNote : meta.clinicalNoteEn}</p>
        </div>
      )}

      {(() => {
        const cp = getBoneClinicalProfile(bone.id)
        if (!cp) return null
        return (
          <div className="info-section info-clinician-card">
            <h4>{isZh ? '临床诊疗速查（骨折 / 易损 / 查体）' : 'Clinical Reference (Fractures / Risks / Exam)'}</h4>
            <div className="clinician-row">
              <span className="clinician-tag fx">{isZh ? '经典骨折' : 'Fractures'}</span>
              <p>{isZh ? cp.fracturesZh : cp.fracturesEn}</p>
            </div>
            <div className="clinician-row">
              <span className="clinician-tag risk">{isZh ? '易损结构' : 'At Risk'}</span>
              <p>{isZh ? cp.atRiskZh : cp.atRiskEn}</p>
            </div>
            <div className="clinician-row">
              <span className="clinician-tag exam">{isZh ? '查体/影像' : 'Exam / Img'}</span>
              <p>{isZh ? cp.examZh : cp.examEn}</p>
            </div>
          </div>
        )
      })()}

      {(isZh ? meta?.landmarks?.length > 0 : meta?.landmarksEn?.length > 0) && (
        <div className="info-section">
          <h4>{isZh ? '骨性标志' : 'Key Landmarks'}</h4>
          <div className="info-chip-list">
            {(isZh ? meta.landmarks : meta.landmarksEn).map((lm) => (
              <span key={lm} className="info-tag">{lm}</span>
            ))}
          </div>
        </div>
      )}

      {articulatingBones.length > 0 && (
        <div className="info-section">
          <h4>{isZh ? `相邻关节骨 (${articulatingBones.length})` : `Articulating Bones (${articulatingBones.length})`}</h4>
          <div className="info-chip-list">
            {articulatingBones.map((nb) => (
              <button
                key={nb.id}
                type="button"
                className="info-link-chip"
                onClick={() => focusBone(nb.id)}
                title={`${nb.nameEn} (${nb.id})`}
              >
                {isZh ? nb.nameZh : nb.nameEn}
              </button>
            ))}
          </div>
        </div>
      )}

      {isZh && (
        <div className="info-section">
          <h4>Description</h4>
          <p className="info-desc-en">{bone.descriptionEn}</p>
        </div>
      )}

      {meta?.aliases?.length > 0 && (
        <div className="info-section">
          <h4>{isZh ? '常用别名 / 缩写' : 'Aliases / Abbreviations'}</h4>
          <div className="info-chip-list">
            {meta.aliases.map((al) => (
              <span key={al} className="info-tag muted">{al}</span>
            ))}
          </div>
        </div>
      )}

      <div className="info-section">
        <h4>{isZh ? '所属分类与编号' : 'Category & ID'}</h4>
        <p>{isZh ? `${category?.name} (${category?.nameEn}) · 共 ${category?.count} 块` : `${category?.nameEn} · ${category?.count} bones`}</p>
        <p className="info-id" style={{ marginTop: 8 }}>{bone.id}</p>
      </div>
    </div>
  )
}
