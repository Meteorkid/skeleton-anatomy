export type BoneCategoryId =
  | 'skull'
  | 'vertebrae'
  | 'thorax'
  | 'upper_limb'
  | 'lower_limb'
  | 'ear_ossicles'

export type ViewMode = 'normal' | 'ghost' | 'isolate'

export type QuizModeType = 'identify' | 'find' | 'relation' | 'clinical'

export interface BoneRecord {
  id: string
  nameZh: string
  nameEn: string
  category: BoneCategoryId
  descriptionZh: string
  descriptionEn: string
}

export interface BoneAnatomyMeta {
  latinName: string
  subGroup: string
  subGroupName: string
  aliases: string[]
  articulations: string[]
  landmarks: string[]
  clinicalNote: string
  clinicalQuestion: string
}

export interface ClipPlaneState {
  axis: 'none' | 'x' | 'y' | 'z'
  position: number
  invert: boolean
}

export interface CameraPreset {
  id: string
  label: string
  position: [number, number, number]
  target: [number, number, number]
}

export interface SkeletonViewerProps {
  className?: string
  showToolbar?: boolean
  onBoneSelect?: (boneId: string | null) => void
}
