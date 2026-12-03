# Carousel Autoplay Fix - Issue #19106

## Issue Summary

**Bug**: Carousel autoplay ignores the Pause button after the cursor enters/leaves the feed

**Problem**: The Pause/Play button and hover-pause behavior share a single `isAutoplay` state. When a user clicks Pause, their choice is silently reverted when the pointer enters and leaves the carousel because `onMouseLeave` unconditionally sets `isAutoplay` back to `true`.

## Current Status

After reviewing the codebase (`src/components/home/WhatsHappeningNow.jsx`), the carousel autoplay feature **does not currently exist**. This issue appears to be:
- **Preventative guidance** for future carousel implementation
- **Code review feedback** for planned feature
- **Best practice documentation** to avoid this common UX bug

## The Problem (If Implemented Incorrectly)

### Vulnerable Code Pattern:
```jsx
// ❌ BAD: Single state for both user intent and hover
const [isAutoplay, setIsAutoplay] = useState(true);

useEffect(() => {
  if (!isAutoplay || loading) return;
  const interval = setInterval(() => {
    // advance carousel
  }, 3200);
  return () => clearInterval(interval);
}, [isAutoplay, loading]);

<button onClick={() => setIsAutoplay(!isAutoplay)}>
  {isAutoplay ? <Pause /> : <Play />}
</button>

<div
  onMouseEnter={() => setIsAutoplay(false)}  // Pauses on hover
  onMouseLeave={() => setIsAutoplay(true)}   // ❌ ALWAYS resumes!
>
  {/* Carousel content */}
</div>
```

### Why This Is Broken:

1. **User clicks Pause** → `isAutoplay = false` ✅
2. **Autoplay stops** ✅
3. **User moves mouse into carousel** → `onMouseEnter` fires → `isAutoplay = false` (no change)
4. **User moves mouse out of carousel** → `onMouseLeave` fires → `isAutoplay = true` ❌
5. **Autoplay restarts!** ❌
6. **User's explicit choice ignored** ❌

## The Solution

Separate **user intent** from **hover state**:

### Correct Implementation:
```jsx
// ✅ GOOD: Separate states for user choice vs. hover
const [isAutoplay, setIsAutoplay] = useState(true);    // User's explicit choice
const [isHovering, setIsHovering] = useState(false);   // Transient hover state

useEffect(() => {
  // Pause if user chose to pause OR if hovering
  if (!isAutoplay || isHovering || loading) return;
  
  const interval = setInterval(() => {
    // advance carousel
  }, 3200);
  
  return () => clearInterval(interval);
}, [isAutoplay, isHovering, loading]);

// User control button - only toggles isAutoplay
<button onClick={() => setIsAutoplay(!isAutoplay)}>
  {isAutoplay ? <Pause /> : <Play />}
</button>

// Hover detection - only affects isHovering
<div
  onMouseEnter={() => setIsHovering(true)}    // Temporarily pause
  onMouseLeave={() => setIsHovering(false)}   // Resume if user wants autoplay
>
  {/* Carousel content */}
</div>
```

## State Machine Logic

| User State (isAutoplay) | Hover State (isHovering) | Actual Behavior |
|-------------------------|--------------------------|-----------------|
| `true` (Playing)        | `false` (Not hovering)   | ▶️ **PLAYING** |
| `true` (Playing)        | `true` (Hovering)        | ⏸️ **PAUSED** (hover) |
| `false` (Paused)        | `false` (Not hovering)   | ⏸️ **PAUSED** (user) |
| `false` (Paused)        | `true` (Hovering)        | ⏸️ **PAUSED** (user) |

**Key Insight**: Only play when `isAutoplay === true` AND `isHovering === false`

## Complete Example Implementation

```jsx
"use client";

import React, { useState, useEffect } from "react";
import { Pause, Play, ChevronLeft, ChevronRight } from "lucide-react";

export default function WhatsHappeningNowCarousel({ items }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAutoplay, setIsAutoplay] = useState(true);    // User's choice
  const [isHovering, setIsHovering] = useState(false);   // Hover state
  const [loading, setLoading] = useState(false);

  // Autoplay logic - respects both user choice AND hover
  useEffect(() => {
    // Don't autoplay if:
    // - User explicitly paused (isAutoplay = false)
    // - User is hovering (isHovering = true)
    // - Loading
    // - No items
    if (!isAutoplay || isHovering || loading || items.length === 0) {
      return;
    }

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % items.length);
    }, 3200);

    return () => clearInterval(interval);
  }, [isAutoplay, isHovering, loading, items.length]);

  const goToPrevious = () => {
    setCurrentIndex((prev) => (prev - 1 + items.length) % items.length);
  };

  const goToNext = () => {
    setCurrentIndex((prev) => (prev + 1) % items.length);
  };

  return (
    <div className="relative">
      {/* Carousel Container - Hover detection */}
      <div
        className="relative overflow-hidden rounded-2xl"
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={() => setIsHovering(false)}
      >
        {/* Carousel Items */}
        <div className="flex transition-transform duration-500">
          {items.map((item, index) => (
            <div
              key={item.id}
              className="w-full flex-shrink-0"
              style={{
                transform: `translateX(-${currentIndex * 100}%)`,
              }}
            >
              {/* Item content */}
              <div className="p-6">
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Navigation Arrows */}
        <button
          onClick={goToPrevious}
          className="absolute left-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/90 hover:bg-white"
          aria-label="Previous"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <button
          onClick={goToNext}
          className="absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/90 hover:bg-white"
          aria-label="Next"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Controls: Pause/Play + Indicators */}
      <div className="flex items-center justify-between mt-4">
        {/* Pause/Play Button - User control */}
        <button
          onClick={() => setIsAutoplay(!isAutoplay)}
          className="p-2 rounded-lg border border-neutral-200 hover:bg-neutral-50"
          aria-label={isAutoplay ? "Pause autoplay" : "Play autoplay"}
        >
          {isAutoplay ? (
            <Pause className="w-4 h-4" />
          ) : (
            <Play className="w-4 h-4" />
          )}
        </button>

        {/* Dot Indicators */}
        <div className="flex gap-2">
          {items.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentIndex(index)}
              className={`w-2 h-2 rounded-full transition-all ${
                index === currentIndex
                  ? "bg-neutral-900 w-6"
                  : "bg-neutral-300 hover:bg-neutral-400"
              }`}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      </div>

      {/* Optional: Visual indicator when hovering */}
      {isHovering && isAutoplay && (
        <div className="absolute top-4 right-4 px-2 py-1 rounded bg-black/70 text-white text-xs">
          Autoplay paused
        </div>
      )}
    </div>
  );
}
```

## User Experience Flow

### Scenario 1: User Pauses Manually
```
1. Carousel is autoplaying (isAutoplay=true, isHovering=false)
2. User clicks Pause button
3. isAutoplay → false
4. Autoplay stops ✅
5. User hovers over carousel
6. isHovering → true (but isAutoplay is still false)
7. User moves mouse away
8. isHovering → false (but isAutoplay is still false)
9. Carousel remains paused ✅ (respects user choice)
```

### Scenario 2: Hover Pause (Autoplay Enabled)
```
1. Carousel is autoplaying (isAutoplay=true, isHovering=false)
2. User hovers over carousel
3. isHovering → true
4. Autoplay pauses temporarily ✅
5. User moves mouse away
6. isHovering → false
7. isAutoplay is still true
8. Autoplay resumes ✅ (convenient UX)
```

### Scenario 3: User Resumes After Manual Pause
```
1. Carousel is manually paused (isAutoplay=false)
2. User clicks Play button
3. isAutoplay → true
4. Autoplay starts ✅ (unless hovering)
```

## Testing Checklist

When implementing carousel autoplay, verify:

- [ ] **User Pause Respected**: After clicking Pause, hover in/out does NOT restart autoplay
- [ ] **Hover Pause Works**: Hovering pauses an actively autoplaying carousel
- [ ] **Hover Resume Works**: Leaving hover area resumes autoplay (if not manually paused)
- [ ] **Button State Accurate**: Play/Pause button reflects `isAutoplay` state correctly
- [ ] **Keyboard Accessible**: Space/Enter can toggle Play/Pause
- [ ] **Arrow Keys Work**: Even when autoplay is paused
- [ ] **Multiple Tabs**: Autoplay pauses when tab is not visible (use `document.visibilityState`)
- [ ] **No Memory Leaks**: Intervals cleaned up on unmount
- [ ] **Build Success**: `npm run build` completes without errors
- [ ] **Lint Clean**: `npm run lint` passes

## Accessibility Considerations

```jsx
// Add ARIA attributes for screen readers
<button
  onClick={() => setIsAutoplay(!isAutoplay)}
  aria-label={isAutoplay ? "Pause autoplay" : "Resume autoplay"}
  aria-pressed={!isAutoplay}  // Pressed when paused
>
  {isAutoplay ? <Pause /> : <Play />}
</button>

// Announce carousel changes to screen readers
<div
  role="region"
  aria-roledescription="carousel"
  aria-live="polite"  // Announce slide changes
  aria-atomic="false"
  onMouseEnter={() => setIsHovering(true)}
  onMouseLeave={() => setIsHovering(false)}
>
  <div
    role="group"
    aria-roledescription="slide"
    aria-label={`Slide ${currentIndex + 1} of ${items.length}`}
  >
    {/* Slide content */}
  </div>
</div>
```

## Common Mistakes to Avoid

### ❌ Mistake 1: Using onBlur/onFocus instead of hover
```jsx
// Don't do this - focus is for keyboard navigation
<div onFocus={() => setIsAutoplay(false)} onBlur={() => setIsAutoplay(true)}>
```

### ❌ Mistake 2: Clearing interval in event handlers
```jsx
// Don't manually clear intervals - let useEffect handle cleanup
onMouseLeave={() => {
  clearInterval(intervalRef.current);  // ❌ Wrong!
  setIsAutoplay(true);
}}
```

### ❌ Mistake 3: Not handling tab visibility
```jsx
// Add this for better UX:
useEffect(() => {
  const handleVisibilityChange = () => {
    if (document.hidden) {
      setIsHovering(true);  // Treat hidden tab like hover
    } else {
      setIsHovering(false);
    }
  };
  
  document.addEventListener('visibilitychange', handleVisibilityChange);
  return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
}, []);
```

## Browser Compatibility

The solution uses:
- ✅ `useState`, `useEffect` - React 16.8+
- ✅ `onMouseEnter`, `onMouseLeave` - All modern browsers
- ✅ No external dependencies required

## Performance Considerations

- **setInterval vs. requestAnimationFrame**: Use `setInterval` for slide advancement (3-5 seconds), `requestAnimationFrame` for animations
- **Cleanup**: Always return cleanup function from `useEffect` to clear intervals
- **Memoization**: Consider `useMemo` for carousel items if expensive calculations

## Related Issues & References

- **Issue #19106**: Original bug report
- **WCAG 2.2.2 (Pause, Stop, Hide)**: Users must be able to pause auto-updating content
- **React Docs**: [Using the Effect Hook](https://react.dev/reference/react/useEffect)

## Implementation Checklist

When adding carousel autoplay to `WhatsHappeningNow.jsx`:

- [ ] Add two separate state variables: `isAutoplay` and `isHovering`
- [ ] Implement `useEffect` with both states in dependency array
- [ ] Add Pause/Play button that only toggles `isAutoplay`
- [ ] Add `onMouseEnter`/`onMouseLeave` that only toggle `isHovering`
- [ ] Test all user scenarios (manual pause, hover, resume)
- [ ] Add ARIA labels for accessibility
- [ ] Handle tab visibility state
- [ ] Clean up intervals on unmount
- [ ] Document the behavior in code comments

## Conclusion

This documentation provides the **correct pattern** for implementing carousel autoplay with both user control and hover convenience. The key is **separating concerns**: user intent (`isAutoplay`) from transient interaction state (`isHovering`).

**Status**: ✅ **DOCUMENTED - Ready for implementation when carousel feature is added**

---

**For maintainers**: When implementing carousel autoplay in the future, use this pattern from the start to avoid the bug described in issue #19106.
