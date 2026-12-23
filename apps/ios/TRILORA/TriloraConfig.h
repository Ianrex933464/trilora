#import <UIKit/UIKit.h>
#import <QuartzCore/QuartzCore.h>

// TRILORA iOS 5+ configuration and small UI helpers.
// Objective-C with ARC; no Swift, no iOS 6+ only APIs, no storyboards.

#ifdef __cplusplus
extern "C" {
#endif

UIColor *TRRGB(CGFloat r, CGFloat g, CGFloat b);
UIColor *TRHex(NSString *hex, UIColor *fallback);
UIColor *TRGreen(void);
UIColor *TRGreenDark(void);
UIColor *TRPink(void);
UIColor *TRFeedBG(void);
UIColor *TRFriendsBG(void);
UIColor *TRDarkBG(void);
UIColor *TRDarkPanel(void);
UIColor *TRTextDark(void);
UIColor *TRTextMid(void);
UIColor *TRTextMuted(void);
UIColor *TRDarkMuted(void);

NSString *TRLang(void);
void TRSetLang(NSString *lang);
BOOL TRIsRo(void);
NSString *TR(NSString *en, NSString *ro);

// Reads a bilingual {en, ro} dictionary or a plain string.
NSString *TRString(id value);
NSString *TRStr(NSDictionary *dict, NSString *key);
NSArray *TRArr(NSDictionary *dict, NSString *key);
NSInteger TRInt(NSDictionary *dict, NSString *key);
BOOL TRBool(NSDictionary *dict, NSString *key);

UIFont *TRFont(CGFloat size, BOOL bold);
UILabel *TRLabel(NSString *text, UIFont *font, UIColor *color);
UIButton *TRButton(NSString *title, UIColor *background, UIColor *foreground, CGFloat fontSize);
UIButton *TRBarButton(NSString *title, id target, SEL action);
UIButton *TROutlineButton(NSString *title, UIColor *foreground, UIColor *border, id target, SEL action);
NSString *TRInitials(NSString *name);
void TRRoundAvatar(UILabel *label, NSString *name, NSString *colorHex);
NSString *TRClock(NSInteger seconds);
NSString *TRNum(long long number);
NSString *TRHumanSize(long long bytes);
void TRAlert(NSString *title, NSString *message);

// Configurable TRILORA Supabase project URL and session token (NSUserDefaults).
NSString *TRDefaultServerURL(void);
NSString *TRPublishableKey(void);
NSString *TRServerURL(void);
void TRSetServerURL(NSString *url);
NSString *TRServerOrigin(void);
NSString *TRResolveURL(NSString *path);
NSString *TRToken(void);
void TRSetToken(NSString *token);
void TRClearSessionDefaults(void);

// Shared server settings alert (UIAlertView with a text field, available since iOS 5).
UIAlertView *TRShowServerAlert(id<UIAlertViewDelegate> delegate);
// Returns YES when a valid URL was saved. Shows an error alert when invalid.
BOOL TRHandleServerAlert(UIAlertView *alert);

#ifdef __cplusplus
}
#endif
