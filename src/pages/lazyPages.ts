import { lazy } from 'react'

// 페이지 단위 코드 분할 (차트 라이브러리를 첫 화면 번들에서 분리)
export const HomePage = lazy(() => import('./HomePage').then((module) => ({ default: module.HomePage })))
export const RegionPage = lazy(() => import('./RegionPage').then((module) => ({ default: module.RegionPage })))
export const ComplexPage = lazy(() => import('./ComplexPage').then((module) => ({ default: module.ComplexPage })))
export const MapPage = lazy(() => import('./MapPage').then((module) => ({ default: module.MapPage })))
export const StatsPage =lazy(() => import('./StatsPage').then((module) => ({ default: module.StatsPage })))
export const NotFoundPage = lazy(() => import('./NotFoundPage').then((module) => ({ default: module.NotFoundPage })))
