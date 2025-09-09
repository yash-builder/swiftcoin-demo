# SwiftCoin Web Application

A modern cryptocurrency wallet and trading platform built with vanilla HTML, CSS, and JavaScript.

## Project Structure

```
├── public/
│   ├── components/          # Reusable UI components
│   │   ├── button.html      # Action buttons component
│   │   ├── tab-group.html   # Tab navigation component  
│   │   ├── table.html       # Wallet table component
│   │   ├── modals.html      # Modal overlays and dialogs
│   │   ├── sidebar.html     # Navigation sidebar
│   ���   ├── header.html      # Main header with user controls
│   │   └── components.css   # Shared styles and design tokens
│   ├── icons/               # SVG icon library
│   │   ├── coin-*.svg       # Cryptocurrency icons
│   │   ├── profile-*.svg    # Profile and user icons
│   │   └── *.svg           # UI icons (close, search, filter, etc.)
│   ├── styles.css           # Global styles
│   ├── wallet/swiftwallet-styles.css    # Wallet-specific styles
│   ├── script.js     # Centralized frontend script
│   ├── index.html           # Dashboard page
│   ├── wallet/swiftwallet.html          # Wallet page
│   └── server.js            # Express server
└── README.md
```

## Design System

### Color Palette

Our design system uses a comprehensive color palette with semantic naming:

#### Primary Colors
- `--primary-100`: #E3F8EF (Light green background)
- `--primary-200`: #AEE3D3 (Lighter green) 
- `--primary-300`: #79D0B5 (Medium green)
- `--primary-400`: #51BE9B (Brand green)
- `--primary-500`: #165043 (Dark green)

#### Text Colors
- `--text-primary`: #242E2D (Main text)
- `--text-secondary`: #6B7280 (Secondary text)
- `--text-tertiary`: #6C7270 (Muted text)
- `--text-accent`: #165043 (Accent text)
- `--text-hyperlink`: #51BE9B (Links)

#### Background Colors
- `--background-primary`: #F7FCFA (Primary background)
- `--background-secondary`: #EAFAF5 (Secondary background)
- `--background-tertiary`: #FAFAFA (Tertiary background)
- `--background-neutral`: #FFFFFF (White background)
- `--background-neutral2`: #F1F3F3 (Light gray background)

#### Alert Colors
- **Success**: #E3F8EF (light), #165043 (dark)
- **Warning**: #FFF3D9 (light), #E79D3C (dark)
- **Error**: #FDE8E8 (light), #E53E3E (dark)
- **Info**: #DDF7FA (light), #1C8DA3 (dark)

#### Utility Colors
- `--stroke-light`: #E6E6E6 (Border color)

### Typography Scale

Using **Montserrat** font family with consistent sizing:

#### Display & Headings
- **Display 1**: 32px, Semi-bold (600) - Page titles
- **Heading 1**: 24px, Semi-bold (600) - Section headers
- **Heading 2**: 20px, Semi-bold (600) - Subsection headers
- **Heading 3**: 16px, Semi-bold (600) - Component headers
- **Heading 4**: 14px, Semi-bold (600) - Small headers

#### Body Text
- **Body 1**: 16px, Medium (400) - Main body text
- **Body 2**: 14px, Semi-bold (400) - Secondary body text
- **Body 3**: 12px, Medium (400) - Small body text

#### UI Text
- **Title 1**: 16px, Medium (500) - Component titles
- **Title 2**: 14px, Medium (500) - Secondary titles
- **Title 3**: 12px, Medium (500) - Small titles
- **Label 1**: 12px, Bold (600) - Form labels
- **Label 2**: 11px, Semi-bold (600) - Small labels

## Component Usage

### Importing Components

Components are loaded dynamically using JavaScript:

```javascript
// Example component loading
const components = [
  { path: '/components/header.html', targetId: 'header-root' },
  { path: '/components/sidebar.html', targetId: 'sidebar-root' },
  { path: '/components/button.html', targetId: 'buttons-root' }
];

// Load components
for (const comp of components) {
  const response = await fetch(comp.path);
  const html = await response.text();
  document.getElementById(comp.targetId).innerHTML = html;
}
```

### Using Icons

Icons are stored as SVG files in `/icons/` and used with:

```html
<!-- Inline SVG (preferred for styling) -->
<img src="/icons/close.svg" alt="Close" class="icon-sm" />

<!-- For interactive icons -->
<button class="icon-button">
  <img src="/icons/search.svg" alt="Search" />
</button>
```

### Component Classes

#### Buttons
- `.action-btn` - Primary action buttons
- `.row-action-btn` - Table row action buttons  
- `.icon-button` - Icon-only buttons

#### Navigation
- `.tab-item` - Tab navigation items
- `.tab-item.active` - Active tab state
- `.nav-item` - Sidebar navigation items
- `.submenu-item` - Submenu items

#### Tables
- `.wallet-table` - Main table container
- `.table-header` - Table header row
- `.table-row` - Table data rows
- `.table-row.highlighted` - Highlighted row state

#### Modals
- `.modal-overlay` - Modal backdrop
- `.modal-close` - Close button
- `.switch-account-modal` - Account switching modal

## Responsive Breakpoints

The design system uses consistent breakpoints:

```css
/* Mobile first approach */
@media (min-width: 768px) { /* Tablet */ }
@media (min-width: 1024px) { /* Desktop */ }
@media (min-width: 1440px) { /* Large desktop */ }
```

## Naming Conventions

### CSS Classes
- Use BEM methodology: `.block__element--modifier`
- Component prefixes: `.wallet-`, `.header-`, `.sidebar-`
- State modifiers: `.--active`, `.--highlighted`, `.--disabled`

### Files
- Components: `kebab-case.html`
- Icons: `kebab-case.svg` with semantic names
- Styles: `kebab-case.css`

## Accessibility

### Color Contrast
All color combinations meet WCAG AA standards:
- Text on backgrounds: minimum 4.5:1 ratio
- Large text: minimum 3:1 ratio
- Interactive elements: minimum 3:1 ratio

### Icons
- All icons include `alt` attributes
- Interactive icons use semantic button elements
- Focus states are clearly visible

### Navigation
- Keyboard navigation supported
- Screen reader compatible
- Proper ARIA labels and roles

## Development

### Setup
```bash
npm install
npm start
# Server runs on http://localhost:3000
```

### File Structure
- Keep components atomic and reusable
- Preserve existing breakpoints when making changes
- Use CSS variables for consistent theming
- Test across mobile, tablet, and desktop viewports

### Adding New Components
1. Create component HTML in `/components/`
2. Add component styles to `components.css`
3. Update this README with usage examples
4. Test responsive behavior on all screen sizes

## Browser Support

- Chrome 88+
- Firefox 85+
- Safari 14+
- Edge 88+

## Contributing

1. Maintain design system consistency
2. Test responsive layouts thoroughly  
3. Preserve accessibility standards
4. Update documentation for new components
5. Follow existing naming conventions
