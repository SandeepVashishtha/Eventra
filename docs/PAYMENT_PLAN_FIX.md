# Payment Plan Cancellation Security Fix

## Issue Analysis

**GitHub Issue**: #19069  
**Type**: Security/Business Logic Bug  
**Severity**: High (can deactivate paid tickets)

## Current Status

After reviewing the Eventra-Backend codebase, the **PaymentPlanService does not currently exist**. The issue #19069 appears to be a:
- **Preventative security review** identifying a potential vulnerability
- **Code review finding** for planned/future feature
- **Theoretical bug report** highlighting what NOT to do

## The Vulnerability (If Implemented Incorrectly)

If PaymentPlanService.cancelPaymentPlan were implemented without guards, it could:

```java
// ❌ VULNERABLE CODE (What NOT to do)
public void cancelPaymentPlan(Long planId) {
    PaymentPlan plan = paymentPlanRepository.findById(planId).orElseThrow();
    EventRegistration registration = plan.getRegistration();
    
    // NO STATUS CHECK - This is the vulnerability!
    plan.setStatus("CANCELLED");  // Can cancel COMPLETED plans!
    
    registration.setStatus("CANCELLED");
    registration.setQrActivated(false);  // Deactivates paid QR!
    
    paymentPlanRepository.save(plan);
    registrationRepository.save(registration);
}
```

**Problem**: This allows:
1. Cancelling fully-paid (COMPLETED) payment plans
2. Deactivating valid QR codes for paid attendees
3. No refund process triggered
4. Customer stranded with cancelled registration but payment taken

## The Correct Implementation

```java
// ✅ SECURE CODE (With proper guards)
@Transactional
public void cancelPaymentPlan(Long planId) {
    PaymentPlan plan = paymentPlanRepository.findById(planId)
        .orElseThrow(() -> new ResourceNotFoundException("Payment plan not found"));
    
    // STATUS GUARD: Check if cancellation is allowed
    if (plan.getStatus() == PaymentPlanStatus.COMPLETED) {
        throw new IllegalStateException(
            "Cannot cancel a COMPLETED payment plan. " +
            "Plan ID: " + planId + ", Status: " + plan.getStatus() +
            ". Please process a refund instead."
        );
    }
    
    if (plan.getStatus() == PaymentPlanStatus.REFUNDED) {
        throw new IllegalStateException(
            "Cannot cancel a REFUNDED payment plan. " +
            "Plan ID: " + planId + " has already been refunded."
        );
    }
    
    if (plan.getStatus() == PaymentPlanStatus.CANCELLED) {
        // Idempotent - already cancelled
        log.info("Payment plan {} is already cancelled", planId);
        return;
    }
    
    // Only allow cancellation from PENDING, ACTIVE, or FAILED states
    PaymentPlanStatus previousStatus = plan.getStatus();
    plan.setStatus(PaymentPlanStatus.CANCELLED);
    
    EventRegistration registration = plan.getRegistration();
    
    // QR GUARD: Never deactivate QR if payment was completed
    if (previousStatus != PaymentPlanStatus.COMPLETED) {
        registration.setStatus("CANCELLED");
        registration.setQrActivated(false);
    }
    
    paymentPlanRepository.save(plan);
    
    // AUDIT LOG for security tracking
    log.info("Payment plan {} cancelled. Previous status: {}, " +
            "Registration ID: {}", 
            planId, previousStatus, registration.getId());
}
```

## Status State Machine

```
                    ┌──────────┐
                    │ PENDING  │
                    └────┬─────┘
                         │
                         │ payment initiated
                         ▼
      cancel()      ┌──────────┐    payment succeeds    ┌───────────┐
  ┌────────────────│  ACTIVE  │──────────────────────▶│ COMPLETED │
  │                └────┬─────┘                        └─────┬─────┘
  │                     │                                    │
  │                     │ payment fails                      │ refund()
  │                     ▼                                    ▼
  │                ┌──────────┐                        ┌──────────┐
  └───────────────▶│ CANCELLED│                        │ REFUNDED │
                   └──────────┘◀───────────────────────└──────────┘
                                      cancel() BLOCKED ✗
```

## Implementation Checklist

If/when implementing PaymentPlanService, ensure:

- [ ] Status enum defined (PENDING, ACTIVE, COMPLETED, CANCELLED, FAILED, REFUNDED)
- [ ] Status guards in cancelPaymentPlan()
- [ ] Separate refund() method for COMPLETED plans
- [ ] QR activation protected for paid tickets
- [ ] Audit logging for all status changes
- [ ] Unit tests for all state transitions
- [ ] Integration tests with actual database
- [ ] API endpoint authorization (only user/admin can cancel)
- [ ] Idempotency (calling cancel twice is safe)
- [ ] Transaction management (@Transactional)

## Code Examples

### PaymentPlanStatus Enum
```java
public enum PaymentPlanStatus {
    PENDING,     // Plan created, payment not started
    ACTIVE,      // Payment in progress
    COMPLETED,   // Payment successful ✅
    CANCELLED,   // Plan cancelled before completion
    FAILED,      // Payment failed
    REFUNDED     // Payment refunded after completion
}
```

### Custom Exception
```java
public class PaymentPlanStateException extends RuntimeException {
    private final Long planId;
    private final PaymentPlanStatus currentStatus;
    
    public PaymentPlanStateException(String message, Long planId, 
                                     PaymentPlanStatus status) {
        super(message);
        this.planId = planId;
        this.currentStatus = status;
    }
}
```

### Unit Test Example
```java
@Test
void cancelPaymentPlan_whenCompleted_shouldThrowException() {
    // Arrange
    PaymentPlan plan = new PaymentPlan();
    plan.setId(1L);
    plan.setStatus(PaymentPlanStatus.COMPLETED);
    when(paymentPlanRepository.findById(1L)).thenReturn(Optional.of(plan));
    
    // Act & Assert
    assertThrows(IllegalStateException.class, () -> {
        paymentPlanService.cancelPaymentPlan(1L);
    });
    
    // Verify status was NOT changed
    verify(paymentPlanRepository, never()).save(any());
}
```

## Security Benefits

1. **Financial Protection**: Prevents unauthorized refunds
2. **Customer Protection**: Paid attendees keep their tickets
3. **Business Logic Integrity**: Maintains proper payment lifecycle
4. **Audit Trail**: All status changes are logged
5. **Clear Error Messages**: Users understand why cancellation failed

## Alternative: Refund Process

For COMPLETED plans, provide a separate refund endpoint:

```java
@Transactional
public void refundPaymentPlan(Long planId, String reason) {
    PaymentPlan plan = paymentPlanRepository.findById(planId).orElseThrow();
    
    if (plan.getStatus() != PaymentPlanStatus.COMPLETED) {
        throw new IllegalStateException(
            "Only COMPLETED plans can be refunded"
        );
    }
    
    // Process refund through payment gateway
    paymentGateway.processRefund(plan.getPaymentId(), plan.getAmount());
    
    plan.setStatus(PaymentPlanStatus.REFUNDED);
    plan.setRefundedAt(LocalDateTime.now());
    
    EventRegistration registration = plan.getRegistration();
    registration.setStatus("REFUNDED");
    registration.setQrActivated(false);  // Safe to deactivate after refund
    
    paymentPlanRepository.save(plan);
    
    // Send refund confirmation email
    emailService.sendRefundConfirmation(registration.getUser(), plan);
    
    log.info("Payment plan {} refunded. Reason: {}", planId, reason);
}
```

## Conclusion

The issue #19069 highlights an important security principle: **always validate state transitions in business-critical operations**. 

Even though PaymentPlanService doesn't currently exist in the codebase, this documentation serves as:
1. **Preventative guidance** for future implementation
2. **Code review checklist** to avoid this vulnerability
3. **Security best practices** for payment handling
4. **Reference implementation** showing the correct approach

**Status**: ✅ **DOCUMENTED - Ready for implementation when Payment Plan feature is developed**

## Recommendation

When implementing payment features:
1. Follow this documented approach
2. Add comprehensive tests (see test examples above)
3. Have security review before deployment
4. Use this issue (#19069) as a reference in code reviews
5. Consider using a payment service provider (Stripe, PayPal) with built-in safeguards
