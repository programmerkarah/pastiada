# UI Standardization Guide

## Overview
This guide documents the glassmorphism design system implemented across the application to ensure consistent UI/UX.

## Design System Components

### 1. PageHeader
**Location**: `resources/js/components/page-header.tsx`

**Purpose**: Standardized page header with icon, title, description, and action buttons

**Usage**:
```tsx
import { PageHeader } from '@/components/page-header';
import { FileText } from 'lucide-react';

<PageHeader 
    icon={FileText}
    title="Page Title"
    description="Optional description text"
    actions={
        <Button className="glass bubble-shadow ...">
            Action Button
        </Button>
    }
/>
```

**Features**:
- Glassmorphism background with `glass` and `bubble-shadow`
- Gradient icon container (blue-500 to emerald-500)
- Responsive layout (stacks on mobile, side-by-side on desktop)
- Optional description and action slots

---

### 2. PageContainer
**Location**: `resources/js/components/page-container.tsx`

**Purpose**: Glassmorphism card container for page content sections

**Usage**:
```tsx
import { PageContainer } from '@/components/page-container';

<PageContainer className="mb-6">
    {/* Your content here */}
</PageContainer>
```

**Features**:
- `glass-card` background with `bubble-shadow`
- Consistent border (`border-white/30` light, `border-white/10` dark)
- Backdrop blur effect
- Responsive padding (p-4 mobile, p-6 desktop)

---

### 3. InfoCard
**Location**: `resources/js/components/info-card.tsx`

**Purpose**: Colored information/alert cards with glassmorphism

**Variants**: `info` (blue), `success` (green), `warning` (amber), `error` (red)

**Usage**:
```tsx
import { InfoCard } from '@/components/info-card';

<InfoCard variant="info" title="Information">
    Your message here
</InfoCard>
```

**Features**:
- Color-coded borders with glassmorphism
- Icon automatically matches variant
- Consistent with glassmorphism theme

---

## CSS Utility Classes

### Glassmorphism Classes (from `resources/css/app.css`)

```css
.glass {
    background: rgba(255, 255, 255, 0.4);
    backdrop-filter: blur(12px);
    @apply dark:bg-black/20;
}

.glass-strong {
    background: rgba(255, 255, 255, 0.6);
    backdrop-filter: blur(20px);
    @apply dark:bg-black/40;
}

.glass-card {
    background: rgba(255, 255, 255, 0.45);
    backdrop-filter: blur(20px);
    @apply dark:bg-black/50;
}

.bubble-shadow {
    box-shadow: 
        0 8px 32px 0 rgba(31, 38, 135, 0.07),
        0 2px 8px 0 rgba(31, 38, 135, 0.05),
        inset 0 -1px 2px 0 rgba(255, 255, 255, 0.1);
}
```

**Usage Guidelines**:
- Use `glass` for lightweight overlays (dropdowns, filters)
- Use `glass-strong` for table headers, emphasized sections
- Use `glass-card` for main content containers (via PageContainer)
- Always pair with `bubble-shadow` for depth
- Always include `backdrop-blur-xl` for enhanced blur

---

## Button Styling

### Primary Action Buttons
```tsx
<Button className="bubble-shadow bg-gradient-to-br from-blue-500 to-emerald-500 px-6 py-3 text-white rounded-xl font-semibold shadow-lg transition hover:shadow-xl">
    Primary Action
</Button>
```

### Secondary/Cancel Buttons
```tsx
<Button 
    variant="outline"
    className="glass bubble-shadow border border-white/30 rounded-xl px-6 py-2.5 backdrop-blur-xl dark:border-white/10"
>
    Cancel
</Button>
```

### Color-Coded Action Buttons
- **Success/Approve**: `bg-gradient-to-br from-emerald-500 to-green-500`
- **Warning/Edit**: `bg-gradient-to-br from-amber-500 to-yellow-500`
- **Danger/Delete**: `bg-gradient-to-br from-red-500 to-red-600`
- **Info/View**: `bg-gradient-to-br from-blue-500 to-emerald-500`

**Rules**:
- Always use `bubble-shadow` for depth
- Use `rounded-xl` (not `rounded-md`)
- Use `br` (bottom-right) gradient direction
- Pair with `transition` and hover effects

---

## Table Styling

### Table Container
```tsx
<PageContainer>
    <div className="overflow-x-auto rounded-2xl">
        <table className="min-w-full">
```

### Table Header
```tsx
<thead>
    <tr className="glass-strong border-b border-white/20 backdrop-blur-xl dark:border-white/10">
        <th className="px-4 py-3 text-left text-sm font-bold text-gray-900 dark:text-white">
            Column Name
        </th>
    </tr>
</thead>
```

### Table Rows
```tsx
<tbody>
    <tr className="border-b border-white/10 transition-all duration-200 hover:bg-white/10 dark:border-white/5 dark:hover:bg-white/5">
        <td className="px-4 py-3">Content</td>
    </tr>
</tbody>
```

**Rules**:
- NO gradient backgrounds on headers (old: `bg-gradient-to-r from-blue-600 to-emerald-600`)
- Use `glass-strong` for header row
- Subtle borders with opacity (`border-white/20`)
- Hover: `hover:bg-white/10` (not gradient hovers)

---

## Form Input Styling

### Text Inputs & Dropdowns
```tsx
<Input 
    className="glass h-11 w-full rounded-xl border border-white/30 px-4 py-2 backdrop-blur-xl transition-all dark:border-white/10"
/>
```

### Dropdown Triggers
```tsx
<DropdownMenuTrigger className="glass flex h-11 w-full items-center gap-2 rounded-xl border border-white/30 px-4 backdrop-blur-xl hover:shadow-md dark:border-white/10">
```

**Rules**:
- Use `glass` (not solid backgrounds)
- Border: `border-white/30` light, `border-white/10` dark
- Always include `backdrop-blur-xl`
- Height: `h-11` standard
- Border radius: `rounded-xl`
- NO `border-2` (use single `border`)

---

## Dialog/Modal Styling

### Dialog Content
```tsx
<DialogContent className="glass-card bubble-shadow max-h-[90vh] max-w-md rounded-3xl border border-white/20 backdrop-blur-xl dark:border-white/10">
```

### Dialog Header
```tsx
<DialogHeader className="border-b border-white/10 pb-4">
    <DialogTitle className="flex items-center gap-2 text-2xl font-bold text-gray-900 dark:text-white">
        <div className="bubble-shadow flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-green-500">
            <Icon className="h-5 w-5 text-white" />
        </div>
        Dialog Title
    </DialogTitle>
</DialogHeader>
```

### Dialog Footer
```tsx
<DialogFooter className="flex justify-end gap-3 border-t border-white/10 pt-4">
    <Button variant="outline" className="glass bubble-shadow ...">Cancel</Button>
    <Button className="bubble-shadow bg-gradient-to-br from-emerald-500 to-green-500 ...">Confirm</Button>
</DialogFooter>
```

**Rules**:
- NO gradient text titles (old: `bg-gradient-to-r ... bg-clip-text text-transparent`)
- Use gradient icon containers instead
- Borders: subtle with opacity (`border-white/10`)
- Always glassmorphic backgrounds

---

## Do's and Don'ts

### ✅ DO
- Use standardized components (PageHeader, PageContainer, InfoCard)
- Use `glass`, `glass-strong`, `glass-card` utilities
- Always pair with `bubble-shadow`
- Use gradient buttons with `bg-gradient-to-br`
- Use `rounded-xl` or `rounded-2xl` for modern look
- Use borders with opacity (`border-white/30`)
- Use consistent spacing (p-4/p-6, gap-4/gap-6)

### ❌ DON'T
- Use hardcoded backgrounds: `bg-white`, `bg-zinc-800`
- Use gradient backgrounds on headers: `bg-gradient-to-r from-blue-600 to-emerald-600`
- Use gradient text: `bg-clip-text text-transparent`
- Use `border-2` (use `border` with opacity instead)
- Use solid borders: `border-gray-200` (use `border-white/30`)
- Use old linear gradients on buttons: `hover:from-blue-700 hover:to-emerald-700`
- Mix multiple color schemes on same page

---

## Migration Checklist

When refactoring a page to glassmorphism:

1. [ ] Replace page header with `<PageHeader>` component
2. [ ] Wrap main sections in `<PageContainer>`
3. [ ] Replace colored info boxes with `<InfoCard variant="...">`
4. [ ] Update all buttons:
   - Primary: `bg-gradient-to-br from-blue-500 to-emerald-500`
   - Add `bubble-shadow` and `rounded-xl`
5. [ ] Update table headers:
   - Remove: `bg-gradient-to-r from-blue-600 to-emerald-600`
   - Add: `glass-strong border-b border-white/20`
6. [ ] Update form inputs:
   - Remove: `border-2 border-gray-300 bg-white`
   - Add: `glass border border-white/30 backdrop-blur-xl`
7. [ ] Update dialogs:
   - Remove: gradient titles
   - Add: gradient icon containers
   - Use: `glass-card bubble-shadow`
8. [ ] Test dark mode appearance
9. [ ] Build and verify no errors

---

## Refactored Pages

### Completed (2/57)
- ✅ `admin/bulk-import.tsx` - Full glassmorphism redesign
- ✅ `persediaan/daftar-permintaan.tsx` - Complete standardization

### Priority Pages (P1)
- `admin/analytics.tsx` - Dashboard analytics
- `admin/reports/monthly-stock.tsx` - Monthly reports
- `admin/index.tsx` - Admin dashboard

### Priority Pages (P2)
- Perencanaan pages (Index, Create, Show)
- Usulan pages (Index, Create, Edit, Show)
- Pelaksanaan pages (Index, Create, Show)
- Transfer pages (Index, Create, Show)

### Priority Pages (P3)
- `persediaan/StokPersediaan.tsx` - Main inventory
- `persediaan/StokAdmin.tsx` - Admin inventory
- `persediaan/FormPermintaan.tsx` - Request form

---

## Examples

### Before (Inconsistent)
```tsx
// ❌ Old inconsistent styling
<h1 className="bg-gradient-to-r from-blue-600 to-emerald-600 bg-clip-text text-transparent">
    Page Title
</h1>
<div className="border-2 border-gray-200 bg-white dark:bg-zinc-800 p-6">
    <Button className="bg-gradient-to-r from-blue-600 to-emerald-600 hover:from-blue-700 hover:to-emerald-700">
        Action
    </Button>
</div>
```

### After (Standardized)
```tsx
// ✅ New standardized glassmorphism
<PageHeader 
    icon={FileText}
    title="Page Title"
    actions={
        <Button className="bubble-shadow bg-gradient-to-br from-blue-500 to-emerald-500 rounded-xl px-6 py-3">
            Action
        </Button>
    }
/>
<PageContainer>
    {/* Content with automatic glassmorphism */}
</PageContainer>
```

---

## Support

For questions or clarifications about the design system, refer to:
- Component files in `resources/js/components/`
- CSS utilities in `resources/css/app.css`
- Refactored pages as reference implementations

## Version
**Last Updated**: January 2025  
**Design System**: Glassmorphism v1.0
