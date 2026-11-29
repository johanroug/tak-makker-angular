import { Component, input } from '@angular/core';

@Component({
  selector: 'app-workspace-icon',
  templateUrl: './workspace-icon.component.html',
  styleUrl: './workspace-icon.component.scss',
})
export class WorkspaceIcon {
  readonly name = input('projects');
  readonly paths: Record<string, string> = {
    install: 'M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6',
    adjustments: 'M3 6h7m4 0h7M3 18h7m4 0h7M14 3v6M10 15v6',
    camera: 'M14.5 4h-5L7 7H3v13h18V7h-4ZM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
    plus: 'M12 4v16M4 12h16',
    sparkles: 'm12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5ZM20 2v4m-2-2h4',
    layers: 'm12 3 10 5-10 5L2 8Zm-10 9 10 5 10-5M2 16l10 5 10-5',
    send: 'm22 2-7 20-4-9-9-4 20-7ZM11 13 22 2',
    houses: 'm2 13 6-6 3 3m-7 2v7h5m0-6 7-7 7 7m-12-2v8h10v-8m-7 8v-5h4v5m1-11V5h2v5',
    lamp: 'M3 13a9 9 0 0 1 18 0ZM6 16l-2 3m8-2v4m6-5 2 3',
    bolt: 'm13 2-9 12h7l-1 8 10-13h-7Z',
    plug: 'm14 7 4-4m-1 7 4-4M9 6l9 9-3 3a4 4 0 0 1-6 0l-3-3a4 4 0 0 1 0-6l3-3ZM7 17l-4 4',
    paintRoller: 'M4 3h13v6H4zM17 6h3v6h-8v3m-2 0h4v6h-4z',
    hammer: 'm13 10-9 9a1.4 1.4 0 0 0 2 2l9-9m-3-3-2-2 3-3h4l4 4-3 3-3-1-2 2-3-3z',
    subscription: 'M3 5h18v14H3ZM3 9h18M7 15h4',
    account: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2Z',
    accountAdd: 'M8.5 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM2 21v-1a6 6 0 0 1 6-6h1a6 6 0 0 1 6 6v1m4-14v8m-4-4h8',
    arrowRight: 'M3 12h17m-6-6 6 6-6 6',
    projects: 'M3 7h7l2 2h9v11H3ZM3 7V4h7l2 3h9v2',
    company: 'M4 21V7h16v14M9 7V3h6v4M8 11h1m6 0h1m-8 4h1m6 0h1M10 21v-3h4v3M2 21h20',
    users:
      'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
    activity: 'M3 12h4l3-8 4 16 3-8h4',
    chat: 'M5 3h14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H9l-6 4V5a2 2 0 0 1 2-2Z',
    chatBubble: 'M12 3c5.5 0 10 3.5 10 8s-4.5 8-10 8a13 13 0 0 1-4.1-.7L2.5 21l1.9-5.1A7 7 0 0 1 2 11c0-4.5 4.5-8 10-8Z',
    tasks: 'M9 5h12M9 12h12M9 19h12M2 5l2 2 3-4M2 12l2 2 3-4M2 19l2 2 3-4',
    checkCircle: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM7.5 12l3 3 6-6',
    warning: 'M10.3 4.5 2.4 18.3A1.8 1.8 0 0 0 4 21h16a1.8 1.8 0 0 0 1.6-2.7L13.7 4.5a2 2 0 0 0-3.4 0ZM12 9v4m0 4h.01',
    chevron: 'm9 5 7 7-7 7',
    clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l4 2',
    wrench: 'M14 7l3 3 4-4a6 6 0 0 1-7 8l-7.5 7.5a2.1 2.1 0 0 1-3-3L11 11a6 6 0 0 1 7-8Z',
    coins: 'M22 5c0 1.7-3.1 3-7 3S8 6.7 8 5s3.1-3 7-3 7 1.3 7 3Zm0 0v9c0 1.7-3.1 3-7 3m7-8c0 1.7-3.1 3-7 3M8 5v5m6 3c0 1.7-2.7 3-6 3s-6-1.3-6-3 2.7-3 6-3 6 1.3 6 3Zm0 0v6c0 1.7-2.7 3-6 3s-6-1.3-6-3v-6m12 3c0 1.7-2.7 3-6 3s-6-1.3-6-3',
    calculator: 'M5 2h14v20H5ZM8 6h8v4H8Zm1 8h.01m6 0h.01m-6 4h.01m6 0h.01',
    materials: 'm12 2 9 5v10l-9 5-9-5V7Zm-9 5 9 5 9-5M12 12v10M7.5 4.5l9 5',
    templateInsert: 'M4 3h10v4h6v14H4ZM14 3v4h6M8 12h8M12 9v6',
    templateSave: 'M4 3h13l4 4v14H3V3ZM7 3v6h10V3M7 21v-8h10v8',
    offers: 'M14 2H5v20h14V7ZM14 2v5h5M8 12h8M8 16h8',
    logout: 'M9 3H3v18h6M13 7l5 5-5 5M7 12h15',
  };
}
