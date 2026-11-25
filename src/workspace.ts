import type { Project } from './types'

export function sortedProjects(projects: Project[]) {
  return projects.filter(project => !project.closed).sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || (b.opened || 0) - (a.opened || 0) || a.name.localeCompare(b.name))
}

export function searchProjects(projects: Project[], query: string, projectsOnly = false) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  return sortedProjects(projects).flatMap(project => {
    const matches = (value: string) => terms.every(term => value.toLowerCase().includes(term))
    const projectMatches = matches(`${project.name} ${project.directory}`)
    const sessions = projectsOnly ? [] : project.sessions.filter(session => !session.archived && matches(`${session.title} ${project.name} ${project.directory}`))
    return projectMatches || sessions.length ? [{ project, sessions }] : []
  })
}

export function draftKey(projectID?: string, sessionID?: string) {
  return JSON.stringify([projectID || '', sessionID || ''])
}
