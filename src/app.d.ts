declare global {
  namespace App {
    interface Locals {
      theme: 'light' | 'dark'
      sidebarCollapsed: boolean
    }
  }
}

export {}
