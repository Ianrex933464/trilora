#import "TriloraConfig.h"

static NSString * const kServerKey = @"trilora_server_url";
static NSString * const kTokenKey = @"trilora_token";
static NSString * const kLangKey = @"trilora_lang";
static NSString * const kDefaultServer = @"https://api.trilora.example/api/v1";
static const NSInteger kServerAlertTag = 900;

UIColor *TRRGB(CGFloat r, CGFloat g, CGFloat b) {
    return [UIColor colorWithRed:r / 255.0f green:g / 255.0f blue:b / 255.0f alpha:1.0f];
}

UIColor *TRHex(NSString *hex, UIColor *fallback) {
    if (![hex isKindOfClass:[NSString class]]) return fallback;
    NSString *s = [hex stringByReplacingOccurrencesOfString:@"#" withString:@""];
    if (s.length != 6) return fallback;
    unsigned int value = 0;
    NSScanner *scanner = [NSScanner scannerWithString:s];
    if (![scanner scanHexInt:&value]) return fallback;
    return TRRGB((value >> 16) & 0xff, (value >> 8) & 0xff, value & 0xff);
}

UIColor *TRGreen(void) { return TRRGB(141, 191, 0); }
UIColor *TRGreenDark(void) { return TRRGB(103, 140, 10); }
UIColor *TRPink(void) { return TRRGB(226, 41, 138); }
UIColor *TRFeedBG(void) { return TRRGB(236, 236, 236); }
UIColor *TRFriendsBG(void) { return TRRGB(229, 229, 229); }
UIColor *TRDarkBG(void) { return TRRGB(17, 17, 17); }
UIColor *TRDarkPanel(void) { return TRRGB(30, 30, 30); }
UIColor *TRTextDark(void) { return TRRGB(46, 46, 46); }
UIColor *TRTextMid(void) { return TRRGB(85, 85, 85); }
UIColor *TRTextMuted(void) { return TRRGB(125, 125, 125); }
UIColor *TRDarkMuted(void) { return TRRGB(164, 164, 164); }

NSString *TRLang(void) {
    NSString *value = [[NSUserDefaults standardUserDefaults] stringForKey:kLangKey];
    return [@"ro" isEqualToString:value] ? @"ro" : @"en";
}

void TRSetLang(NSString *lang) {
    NSString *value = [@"ro" isEqualToString:lang] ? @"ro" : @"en";
    [[NSUserDefaults standardUserDefaults] setObject:value forKey:kLangKey];
    [[NSUserDefaults standardUserDefaults] synchronize];
}

BOOL TRIsRo(void) { return [@"ro" isEqualToString:TRLang()]; }

NSString *TR(NSString *en, NSString *ro) { return TRIsRo() ? ro : en; }

NSString *TRString(id value) {
    if (!value) return @"";
    if ([value isKindOfClass:[NSString class]]) return (NSString *)value;
    if ([value isKindOfClass:[NSDictionary class]]) {
        NSDictionary *d = (NSDictionary *)value;
        id picked = [d objectForKey:TRLang()];
        if (![picked isKindOfClass:[NSString class]] || [(NSString *)picked length] == 0) {
            picked = [d objectForKey:@"en"];
        }
        if (![picked isKindOfClass:[NSString class]] || [(NSString *)picked length] == 0) {
            picked = [d objectForKey:@"ro"];
        }
        if (![picked isKindOfClass:[NSString class]]) picked = [d objectForKey:@"value"];
        return [picked isKindOfClass:[NSString class]] ? (NSString *)picked : @"";
    }
    if ([value isKindOfClass:[NSNumber class]]) return [(NSNumber *)value stringValue];
    return @"";
}

NSString *TRStr(NSDictionary *dict, NSString *key) {
    if (![dict isKindOfClass:[NSDictionary class]] || !key) return @"";
    return TRString([dict objectForKey:key]);
}

NSArray *TRArr(NSDictionary *dict, NSString *key) {
    if (![dict isKindOfClass:[NSDictionary class]] || !key) return [NSArray array];
    id value = [dict objectForKey:key];
    return [value isKindOfClass:[NSArray class]] ? (NSArray *)value : [NSArray array];
}

NSInteger TRInt(NSDictionary *dict, NSString *key) {
    if (![dict isKindOfClass:[NSDictionary class]] || !key) return 0;
    id value = [dict objectForKey:key];
    return [value respondsToSelector:@selector(integerValue)] ? [value integerValue] : 0;
}

BOOL TRBool(NSDictionary *dict, NSString *key) {
    if (![dict isKindOfClass:[NSDictionary class]] || !key) return NO;
    id value = [dict objectForKey:key];
    return [value respondsToSelector:@selector(boolValue)] ? [value boolValue] : NO;
}

UIFont *TRFont(CGFloat size, BOOL bold) {
    return bold ? [UIFont boldSystemFontOfSize:size] : [UIFont systemFontOfSize:size];
}

UILabel *TRLabel(NSString *text, UIFont *font, UIColor *color) {
    UILabel *label = [[UILabel alloc] initWithFrame:CGRectZero];
    label.backgroundColor = [UIColor clearColor];
    label.font = font;
    label.textColor = color;
    label.text = text ? text : @"";
    label.numberOfLines = 0;
    label.lineBreakMode = UILineBreakModeWordWrap;
    return label;
}

UIButton *TRButton(NSString *title, UIColor *background, UIColor *foreground, CGFloat fontSize) {
    UIButton *b = [UIButton buttonWithType:UIButtonTypeCustom];
    [b setTitle:title forState:UIControlStateNormal];
    [b setTitleColor:foreground forState:UIControlStateNormal];
    [b.titleLabel setFont:TRFont(fontSize, YES)];
    [b setBackgroundColor:background];
    b.layer.cornerRadius = 2.0f;
    b.layer.borderWidth = 1.0f;
    b.layer.borderColor = [background CGColor];
    return b;
}

UIButton *TRBarButton(NSString *title, id target, SEL action) {
    UIButton *b = [UIButton buttonWithType:UIButtonTypeCustom];
    [b setTitle:title forState:UIControlStateNormal];
    [b setTitleColor:[UIColor whiteColor] forState:UIControlStateNormal];
    [b.titleLabel setFont:TRFont(11.0f, YES)];
    [b setBackgroundColor:[UIColor clearColor]];
    if (target && action) [b addTarget:target action:action forControlEvents:UIControlEventTouchUpInside];
    return b;
}

UIButton *TROutlineButton(NSString *title, UIColor *foreground, UIColor *border, id target, SEL action) {
    UIButton *b = TRButton(title, [UIColor clearColor], foreground, 12.0f);
    b.layer.borderColor = [border CGColor];
    b.layer.borderWidth = 1.0f;
    b.layer.cornerRadius = 2.0f;
    if (target && action) [b addTarget:target action:action forControlEvents:UIControlEventTouchUpInside];
    return b;
}

NSString *TRInitials(NSString *name) {
    if (![name isKindOfClass:[NSString class]] || name.length == 0) return @"?";
    NSArray *parts = [name componentsSeparatedByString:@" "];
    NSMutableArray *clean = [NSMutableArray array];
    for (NSString *p in parts) if (p.length > 0) [clean addObject:p];
    if (clean.count == 0) return @"?";
    NSString *first = [clean objectAtIndex:0];
    if (clean.count > 1) {
        NSString *last = [clean lastObject];
        return [[NSString stringWithFormat:@"%@%@", [first substringToIndex:1], [last substringToIndex:1]] uppercaseString];
    }
    return [[first substringToIndex:MIN((NSUInteger)2, first.length)] uppercaseString];
}

void TRRoundAvatar(UILabel *label, NSString *name, NSString *colorHex) {
    if (!label) return;
    CGFloat side = label.bounds.size.width;
    label.layer.cornerRadius = side / 2.0f;
    label.layer.masksToBounds = YES;
    label.layer.borderWidth = 1.0f;
    label.layer.borderColor = [UIColor colorWithWhite:1.0f alpha:0.35f].CGColor;
    label.backgroundColor = TRHex(colorHex, TRRGB(84, 117, 138));
    label.textColor = [UIColor whiteColor];
    label.textAlignment = UITextAlignmentCenter;
    label.text = TRInitials(name);
}

NSString *TRClock(NSInteger seconds) {
    if (seconds < 0) seconds = 0;
    NSInteger m = seconds / 60;
    NSInteger s = seconds % 60;
    return [NSString stringWithFormat:@"%ld:%02ld", (long)m, (long)s];
}

NSString *TRNum(long long number) {
    NSNumberFormatter *f = [[NSNumberFormatter alloc] init];
    [f setNumberStyle:NSNumberFormatterDecimalStyle];
    [f setGroupingSeparator:TRIsRo() ? @"." : @","];
    [f setUsesGroupingSeparator:YES];
    NSString *s = [f stringFromNumber:[NSNumber numberWithLongLong:number]];
    return s ? s : [NSString stringWithFormat:@"%lld", number];
}

NSString *TRHumanSize(long long bytes) {
    if (bytes >= 1024 * 1024) return [NSString stringWithFormat:@"%.2f MB", bytes / 1048576.0];
    if (bytes >= 1024) return [NSString stringWithFormat:@"%.1f KB", bytes / 1024.0];
    return [NSString stringWithFormat:@"%lld B", bytes];
}

void TRAlert(NSString *title, NSString *message) {
    UIAlertView *a = [[UIAlertView alloc] initWithTitle:title message:message delegate:nil cancelButtonTitle:@"OK" otherButtonTitles:nil];
    [a show];
}

NSString *TRDefaultServerURL(void) { return kDefaultServer; }

NSString *TRServerURL(void) {
    NSString *value = [[NSUserDefaults standardUserDefaults] stringForKey:kServerKey];
    if (![value isKindOfClass:[NSString class]] || value.length == 0) value = kDefaultServer;
    return value;
}

void TRSetServerURL(NSString *url) {
    NSString *value = url ? [url stringByTrimmingCharactersInSet:[NSCharacterSet whitespaceAndNewlineCharacterSet]] : @"";
    while ([value hasSuffix:@"/"]) value = [value substringToIndex:value.length - 1];
    if (value.length == 0) value = kDefaultServer;
    [[NSUserDefaults standardUserDefaults] setObject:value forKey:kServerKey];
    [[NSUserDefaults standardUserDefaults] synchronize];
}

NSString *TRServerOrigin(void) {
    NSString *base = TRServerURL();
    NSRange r = [base rangeOfString:@"/api/"];
    if (r.location != NSNotFound && r.location > 0) return [base substringToIndex:r.location];
    return base;
}

NSString *TRResolveURL(NSString *path) {
    if (![path isKindOfClass:[NSString class]] || path.length == 0) return @"";
    NSString *lower = [path lowercaseString];
    if ([lower hasPrefix:@"http://"] || [lower hasPrefix:@"https://"]) return path;
    if ([path hasPrefix:@"/"]) return [TRServerOrigin() stringByAppendingString:path];
    return [NSString stringWithFormat:@"%@/%@", TRServerOrigin(), path];
}

NSString *TRToken(void) {
    NSString *t = [[NSUserDefaults standardUserDefaults] stringForKey:kTokenKey];
    return [t isKindOfClass:[NSString class]] ? t : @"";
}

void TRSetToken(NSString *token) {
    if (token.length > 0) [[NSUserDefaults standardUserDefaults] setObject:token forKey:kTokenKey];
    else [[NSUserDefaults standardUserDefaults] removeObjectForKey:kTokenKey];
    [[NSUserDefaults standardUserDefaults] synchronize];
}

void TRClearSessionDefaults(void) {
    [[NSUserDefaults standardUserDefaults] removeObjectForKey:kTokenKey];
    [[NSUserDefaults standardUserDefaults] synchronize];
}

UIAlertView *TRShowServerAlert(id<UIAlertViewDelegate> delegate) {
    UIAlertView *a = [[UIAlertView alloc] initWithTitle:TR(@"TRILORA API server", @"Server API TRILORA")
                                                message:TR(@"Base URL, for example https://api.trilora.example/api/v1", @"Adresa de bază, de exemplu https://api.trilora.example/api/v1")
                                               delegate:delegate
                                      cancelButtonTitle:TR(@"Cancel", @"Anulează")
                                      otherButtonTitles:TR(@"Save", @"Salvează"), nil];
    a.alertViewStyle = UIAlertViewStylePlainTextInput;
    a.tag = kServerAlertTag;
    UITextField *field = [a textFieldAtIndex:0];
    field.text = TRServerURL();
    field.keyboardType = UIKeyboardTypeURL;
    field.autocapitalizationType = UITextAutocapitalizationTypeNone;
    field.autocorrectionType = UITextAutocorrectionTypeNo;
    [a show];
    return a;
}

BOOL TRHandleServerAlert(UIAlertView *alert) {
    if (!alert || alert.tag != kServerAlertTag) return NO;
    UITextField *field = [alert textFieldAtIndex:0];
    NSString *url = [field.text stringByTrimmingCharactersInSet:[NSCharacterSet whitespaceAndNewlineCharacterSet]];
    while ([url hasSuffix:@"/"]) url = [url substringToIndex:url.length - 1];
    NSString *lower = [url lowercaseString];
    BOOL valid = ([lower hasPrefix:@"http://"] || [lower hasPrefix:@"https://"]) && url.length >= 10;
    if (valid && [lower rangeOfString:@"trilulilu"].location != NSNotFound) {
        TRAlert(TR(@"Server not allowed", @"Server nepermis"), TR(@"Use your own TRILORA API server. The original Trilulilu servers are not allowed.", @"Folosește propriul server API TRILORA. Serverele Trilulilu originale nu sunt permise."));
        return NO;
    }
    if (!valid) {
        TRAlert(TR(@"Invalid server URL", @"Adresă de server invalidă"), TR(@"Enter a valid http:// or https:// TRILORA API URL, for example https://api.trilora.example/api/v1.", @"Introdu o adresă API TRILORA validă http:// sau https://, de exemplu https://api.trilora.example/api/v1."));
        return NO;
    }
    TRSetServerURL(url);
    return YES;
}
