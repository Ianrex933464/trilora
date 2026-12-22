#import "TriloraViewControllers.h"
#import "TriloraConfig.h"
#import "TriloraApi.h"
#import "TriloraContent.h"

static CGFloat TRMeasureHeight(NSString *text, UIFont *font, CGFloat width) {
    if (!text || text.length == 0) return 0.0f;
    CGSize size = [text sizeWithFont:font constrainedToSize:CGSizeMake(width, 4000.0f) lineBreakMode:UILineBreakModeWordWrap];
    return ceilf(size.height) + 2.0f;
}

@implementation TriloraInfoViewController {
    NSString *_page;
    UIScrollView *_scroll;
    UILabel *_headerTitle;
    CGFloat _scrollY;
    NSString *_androidURL;
    NSString *_iosURL;
}

- (id)initWithPage:(NSString *)page {
    self = [super initWithNibName:nil bundle:nil];
    if (self) _page = [page copy];
    return self;
}

- (NSString *)pageTitle {
    if ([_page isEqualToString:@"downloads"]) return TR(@"DOWNLOADS", @"DESCĂRCĂRI");
    if ([_page isEqualToString:@"rules"]) return TR(@"RULES", @"REGULI");
    if ([_page isEqualToString:@"account"]) return TR(@"ACCOUNT", @"CONT");
    return @"FAQ";
}

- (void)viewDidLoad {
    [super viewDidLoad];
    self.view.backgroundColor = TRFeedBG();
    CGFloat w = self.view.bounds.size.width;
    CGFloat h = self.view.bounds.size.height;
    UIView *bar = [[UIView alloc] initWithFrame:CGRectMake(0.0f, 0.0f, w, 44.0f)];
    bar.backgroundColor = TRGreen();
    [self.view addSubview:bar];
    UIButton *back = TRBarButton(@"←", self, @selector(goBack));
    back.frame = CGRectMake(4.0f, 6.0f, 40.0f, 32.0f);
    back.titleLabel.font = TRFont(22.0f, YES);
    [bar addSubview:back];
    UILabel *logo = TRLabel(@"trilora", TRFont(22.0f, YES), [UIColor whiteColor]);
    logo.frame = CGRectMake(46.0f, 8.0f, 130.0f, 28.0f);
    [bar addSubview:logo];
    _headerTitle = TRLabel([self pageTitle], TRFont(11.0f, YES), TRRGB(244, 255, 224));
    _headerTitle.textAlignment = UITextAlignmentRight;
    _headerTitle.frame = CGRectMake(w - 160.0f, 13.0f, 150.0f, 18.0f);
    [bar addSubview:_headerTitle];

    _scroll = [[UIScrollView alloc] initWithFrame:CGRectMake(0.0f, 44.0f, w, h - 44.0f)];
    _scroll.backgroundColor = TRRGB(244, 244, 244);
    _scroll.alwaysBounceVertical = YES;
    [self.view addSubview:_scroll];
    [self rebuild];
}

- (void)clearContent {
    for (UIView *v in [_scroll.subviews copy]) [v removeFromSuperview];
    _scrollY = 10.0f;
    _scroll.contentSize = CGSizeMake(_scroll.bounds.size.width, _scrollY);
}

- (void)rebuild {
    if (![self isViewLoaded]) return;
    _headerTitle.text = [self pageTitle];
    if ([_page isEqualToString:@"downloads"]) {
        [self loadDownloads];
        return;
    }
    [self clearContent];
    if ([_page isEqualToString:@"rules"]) {
        [self renderArticle:TRRulesSections(TRIsRo()) title:TR(@"Community rules", @"Regulile comunității") subtitle:TR(@"Privacy expectations, acceptable behaviour, copyright and moderation.", @"Confidențialitate, comportament acceptat, drepturi de autor și moderare.")];
    } else if ([_page isEqualToString:@"account"]) {
        [self renderAccount];
    } else {
        [self renderArticle:TRFaqSections(TRIsRo()) title:TR(@"Frequently asked questions", @"Întrebări frecvente") subtitle:TR(@"Registration, account, uploads, playback, profiles, messaging, installation and recovery.", @"Înregistrare, cont, încărcări, redare, profiluri, mesagerie, instalare și recuperare.")];
    }
}

- (UIView *)newCard {
    UIView *card = [[UIView alloc] initWithFrame:CGRectZero];
    card.backgroundColor = [UIColor whiteColor];
    card.layer.borderWidth = 1.0f;
    card.layer.borderColor = [TRRGB(210, 210, 210) CGColor];
    card.layer.cornerRadius = 2.0f;
    return card;
}

- (void)finishCard:(UIView *)card bottom:(CGFloat)bottom {
    CGFloat w = _scroll.bounds.size.width;
    CGFloat h = bottom + 14.0f;
    card.frame = CGRectMake(12.0f, _scrollY, w - 24.0f, h);
    [_scroll addSubview:card];
    _scrollY += h + 10.0f;
    _scroll.contentSize = CGSizeMake(w, _scrollY + 10.0f);
}

- (CGFloat)addText:(NSString *)text font:(UIFont *)font color:(UIColor *)color to:(UIView *)parent x:(CGFloat)x y:(CGFloat)y width:(CGFloat)width {
    CGFloat h = TRMeasureHeight(text, font, width);
    if (h <= 0.0f) return y;
    UILabel *label = TRLabel(text, font, color);
    label.frame = CGRectMake(x, y, width, h);
    [parent addSubview:label];
    return y + h;
}

- (UIButton *)addButton:(UIButton *)button to:(UIView *)parent x:(CGFloat)x y:(CGFloat *)y width:(CGFloat)width {
    button.frame = CGRectMake(x, *y, width, 40.0f);
    [parent addSubview:button];
    *y += 50.0f;
    return button;
}

- (void)renderArticle:(NSArray *)sections title:(NSString *)title subtitle:(NSString *)subtitle {
    CGFloat w = _scroll.bounds.size.width;
    CGFloat inner = w - 52.0f;
    UIView *head = [self newCard];
    CGFloat y = 14.0f;
    y = [self addText:title font:TRFont(21.0f, YES) color:TRTextDark() to:head x:14.0f y:y width:inner];
    y += 4.0f;
    y = [self addText:subtitle font:TRFont(12.0f, NO) color:TRTextMuted() to:head x:14.0f y:y width:inner];
    [self finishCard:head bottom:y];

    for (NSDictionary *section in sections) {
        UIView *card = [self newCard];
        CGFloat cy = 14.0f;
        cy = [self addText:TRStr(section, @"title") font:TRFont(14.0f, YES) color:TRGreenDark() to:card x:14.0f y:cy width:inner];
        cy += 5.0f;
        cy = [self addText:TRStr(section, @"body") font:TRFont(13.0f, NO) color:TRRGB(68, 68, 68) to:card x:14.0f y:cy width:inner];
        [self finishCard:card bottom:cy];
    }
}

#pragma mark - Downloads

- (void)loadDownloads {
    [self clearContent];
    UIView *loading = [self newCard];
    CGFloat y = 14.0f;
    y = [self addText:TR(@"Download TRILORA", @"Descarcă TRILORA") font:TRFont(21.0f, YES) color:TRTextDark() to:loading x:14.0f y:y width:_scroll.bounds.size.width - 52.0f];
    y += 6.0f;
    y = [self addText:TR(@"Loading…", @"Se încarcă…") font:TRFont(13.0f, NO) color:TRTextMuted() to:loading x:14.0f y:y width:_scroll.bounds.size.width - 52.0f];
    [self finishCard:loading bottom:y];

    [[TriloraApi shared] releasesWithCompletion:^(id json, NSError *error) {
        if (![self isViewLoaded]) return;
        if (!error && [json isKindOfClass:[NSDictionary class]]) [self renderDownloads:(NSDictionary *)json];
        else [self renderDownloadsOffline];
    }];
}

- (void)renderDownloadsOffline {
    [self clearContent];
    CGFloat inner = _scroll.bounds.size.width - 52.0f;
    UIView *card = [self newCard];
    CGFloat y = 14.0f;
    y = [self addText:TR(@"Download TRILORA", @"Descarcă TRILORA") font:TRFont(21.0f, YES) color:TRTextDark() to:card x:14.0f y:y width:inner];
    y += 6.0f;
    y = [self addText:TR(@"Cannot reach the TRILORA server. Check your connection and the server URL.", @"Serverul TRILORA nu răspunde. Verifică conexiunea și adresa serverului.") font:TRFont(13.0f, NO) color:TRRGB(68, 68, 68) to:card x:14.0f y:y width:inner];
    y += 8.0f;
    UIButton *retry = TRButton(TR(@"Try again", @"Încearcă din nou"), TRGreen(), [UIColor whiteColor], 13.0f);
    [retry addTarget:self action:@selector(retryDownloads) forControlEvents:UIControlEventTouchUpInside];
    [self addButton:retry to:card x:14.0f y:&y width:inner];
    [self finishCard:card bottom:y];
}

- (void)retryDownloads { [self loadDownloads]; }

- (void)renderDownloads:(NSDictionary *)payload {
    [self clearContent];
    CGFloat w = _scroll.bounds.size.width;
    CGFloat inner = w - 52.0f;
    _androidURL = nil;
    _iosURL = nil;

    UIView *head = [self newCard];
    CGFloat y = 14.0f;
    y = [self addText:TR(@"Download TRILORA", @"Descarcă TRILORA") font:TRFont(21.0f, YES) color:TRTextDark() to:head x:14.0f y:y width:inner];
    y += 4.0f;
    y = [self addText:TR(@"Official applications for Android and iOS. A download button appears only when a valid build is published on this server.", @"Aplicații oficiale pentru Android și iOS. Un buton de descărcare apare doar când pe server este publicată o versiune validă.") font:TRFont(12.0f, NO) color:TRRGB(102, 102, 102) to:head x:14.0f y:y width:inner];
    y += 6.0f;
    y = [self addText:[NSString stringWithFormat:TR(@"Server: %@", @"Server: %@"), TRServerURL()] font:TRFont(11.0f, NO) color:TRTextMuted() to:head x:14.0f y:y width:inner];
    y += 8.0f;
    UIButton *change = TROutlineButton(TR(@"Change server", @"Schimbă serverul"), TRTextDark(), TRRGB(154, 154, 154), self, @selector(showServer));
    [self addButton:change to:head x:14.0f y:&y width:inner];
    [self finishCard:head bottom:y];

    NSDictionary *android = [payload objectForKey:@"android"];
    if ([android isKindOfClass:[NSDictionary class]]) [self addAndroidCard:android width:w inner:inner];
    NSDictionary *ios = [payload objectForKey:@"ios"];
    if ([ios isKindOfClass:[NSDictionary class]]) [self addIosCard:ios width:w inner:inner];
    NSArray *history = [payload objectForKey:@"history"];
    if ([history isKindOfClass:[NSArray class]]) [self addHistoryCard:history width:w inner:inner];
}

- (void)addAndroidCard:(NSDictionary *)rel width:(CGFloat)w inner:(CGFloat)inner {
    UIView *card = [self newCard];
    CGFloat y = 14.0f;
    y = [self addText:TR(@"TRILORA for Android", @"TRILORA pentru Android") font:TRFont(16.0f, YES) color:TRTextDark() to:card x:14.0f y:y width:inner];
    y += 6.0f;
    y = [self addText:[NSString stringWithFormat:TR(@"Version: %@", @"Versiune: %@"), TRStr(rel, @"version")] font:TRFont(12.0f, NO) color:TRRGB(68, 68, 68) to:card x:14.0f y:y width:inner];
    long long size = [[rel objectForKey:@"sizeBytes"] respondsToSelector:@selector(longLongValue)] ? [[rel objectForKey:@"sizeBytes"] longLongValue] : 0;
    y = [self addText:[NSString stringWithFormat:TR(@"File size: %@", @"Mărime: %@"), size > 0 ? TRHumanSize(size) : TR(@"Unknown", @"Necunoscută")] font:TRFont(12.0f, NO) color:TRRGB(68, 68, 68) to:card x:14.0f y:y width:inner];
    NSString *date = TRStr(rel, @"releasedAt");
    y = [self addText:[NSString stringWithFormat:TR(@"Release date: %@", @"Data lansării: %@"), date.length > 0 ? date : TR(@"Not published yet", @"Nu este publicată încă")] font:TRFont(12.0f, NO) color:TRRGB(68, 68, 68) to:card x:14.0f y:y width:inner];
    y = [self addText:[NSString stringWithFormat:TR(@"Supported systems: %@", @"Sisteme acceptate: %@"), TR(@"Android 4.0 (API 14) and newer", @"Android 4.0 (API 14) și mai nou")] font:TRFont(12.0f, NO) color:TRRGB(68, 68, 68) to:card x:14.0f y:y width:inner];
    NSString *pkg = TRStr(rel, @"packageId");
    if (pkg.length > 0) y = [self addText:[@"Package: " stringByAppendingString:pkg] font:TRFont(11.0f, NO) color:TRTextMuted() to:card x:14.0f y:y width:inner];
    NSString *url = TRStr(rel, @"downloadUrl");
    if (url.length == 0) url = TRStr(rel, @"url");
    if (url.length > 0) url = TRResolveURL(url);
    if (TRBool(rel, @"available") && url.length > 0) {
        _androidURL = url;
        y += 8.0f;
        UIButton *dl = TRButton(TR(@"Download TRILORA APK", @"Descarcă APK-ul TRILORA"), TRGreen(), [UIColor whiteColor], 13.0f);
        [dl addTarget:self action:@selector(downloadAndroid) forControlEvents:UIControlEventTouchUpInside];
        [self addButton:dl to:card x:14.0f y:&y width:inner];
        NSString *sha = TRStr(rel, @"sha256");
        if (sha.length > 0) y = [self addText:[@"SHA-256: " stringByAppendingString:sha] font:TRFont(9.0f, NO) color:TRTextMuted() to:card x:14.0f y:y width:inner];
    } else {
        y += 4.0f;
        y = [self addText:TR(@"No downloadable build is published yet.", @"Nu este publicată încă o versiune de descărcat.") font:TRFont(12.0f, YES) color:TRRGB(176, 38, 38) to:card x:14.0f y:y width:inner];
    }
    y += 10.0f;
    y = [self addText:TR(@"Installation", @"Instalare") font:TRFont(13.0f, YES) color:TRTextDark() to:card x:14.0f y:y width:inner];
    y += 3.0f;
    NSString *steps = TR(@"1. Open this screen on your Android phone.\n2. Tap the download button and allow installation from this source when Android asks.\n3. Open the downloaded APK and install it.\n4. Start TRILORA, open MENU -> Server settings and enter your TRILORA API URL.\n5. Sign in with your TRILORA account.", @"1. Deschide acest ecran pe telefonul Android.\n2. Atinge butonul de descărcare și permite instalarea din această sursă când Android întreabă.\n3. Deschide APK-ul descărcat și instalează-l.\n4. Pornește TRILORA, deschide MENU -> Setări server și introdu adresa API TRILORA.\n5. Intră în cont cu contul tău TRILORA.");
    y = [self addText:steps font:TRFont(12.0f, NO) color:TRRGB(68, 68, 68) to:card x:14.0f y:y width:inner];
    y = [self addNotes:TRArr(rel, @"notes") to:card y:y inner:inner];
    [self finishCard:card bottom:y];
}

- (void)addIosCard:(NSDictionary *)rel width:(CGFloat)w inner:(CGFloat)inner {
    UIView *card = [self newCard];
    CGFloat y = 14.0f;
    y = [self addText:TR(@"TRILORA for iOS", @"TRILORA pentru iOS") font:TRFont(16.0f, YES) color:TRTextDark() to:card x:14.0f y:y width:inner];
    y += 6.0f;
    NSString *ver = TRStr(rel, @"version");
    if (ver.length > 0) y = [self addText:[NSString stringWithFormat:TR(@"Version: %@", @"Versiune: %@"), ver] font:TRFont(12.0f, NO) color:TRRGB(68, 68, 68) to:card x:14.0f y:y width:inner];
    long long size = [[rel objectForKey:@"sizeBytes"] respondsToSelector:@selector(longLongValue)] ? [[rel objectForKey:@"sizeBytes"] longLongValue] : 0;
    y = [self addText:[NSString stringWithFormat:TR(@"File size: %@", @"Mărime: %@"), size > 0 ? TRHumanSize(size) : TR(@"Not published yet", @"Nu este publicată încă")] font:TRFont(12.0f, NO) color:TRRGB(68, 68, 68) to:card x:14.0f y:y width:inner];
    y = [self addText:[NSString stringWithFormat:TR(@"Supported systems: %@", @"Sisteme acceptate: %@"), TR(@"iOS 5.0 and newer (source only)", @"iOS 5.0 și mai nou (doar sursă)")] font:TRFont(12.0f, NO) color:TRRGB(68, 68, 68) to:card x:14.0f y:y width:inner];
    NSString *url = TRStr(rel, @"downloadUrl");
    if (url.length == 0) url = TRStr(rel, @"url");
    if (url.length > 0) url = TRResolveURL(url);
    if (TRBool(rel, @"available") && url.length > 0) {
        _iosURL = url;
        y += 8.0f;
        UIButton *dl = TRButton(TR(@"Download TRILORA IPA", @"Descarcă IPA TRILORA"), TRGreen(), [UIColor whiteColor], 13.0f);
        [dl addTarget:self action:@selector(downloadIos) forControlEvents:UIControlEventTouchUpInside];
        [self addButton:dl to:card x:14.0f y:&y width:inner];
    } else {
        y += 4.0f;
        y = [self addText:TR(@"No signed IPA is available. Building and signing an iOS app needs macOS with Xcode and an Apple signing certificate or provisioning profile. The Objective-C source for iOS 5+ is included with the project.", @"Nu există un IPA semnat. Compilarea și semnarea unei aplicații iOS necesită macOS cu Xcode și un certificat sau profil de provisionare Apple. Codul sursă Objective-C pentru iOS 5+ este inclus în proiect.") font:TRFont(12.0f, NO) color:TRRGB(68, 68, 68) to:card x:14.0f y:y width:inner];
    }
    y += 10.0f;
    y = [self addText:TR(@"Installation", @"Instalare") font:TRFont(13.0f, YES) color:TRTextDark() to:card x:14.0f y:y width:inner];
    y += 3.0f;
    NSString *steps = TR(@"1. Open the iOS project in apps/ios on a Mac with Xcode.\n2. Set your bundle identifier and signing team.\n3. Build and install on a device with iOS 5 or newer.\n4. In the app, open MENU -> Server settings and enter your TRILORA API URL.\n5. Sign in with your TRILORA account.", @"1. Deschide proiectul iOS din apps/ios pe un Mac cu Xcode.\n2. Setează identificatorul aplicației și echipa de semnare.\n3. Compilează și instalează pe un dispozitiv cu iOS 5 sau mai nou.\n4. În aplicație, deschide MENU -> Setări server și introdu adresa API TRILORA.\n5. Intră în cont cu contul tău TRILORA.");
    y = [self addText:steps font:TRFont(12.0f, NO) color:TRRGB(68, 68, 68) to:card x:14.0f y:y width:inner];
    y = [self addNotes:TRArr(rel, @"notes") to:card y:y inner:inner];
    [self finishCard:card bottom:y];
}

- (CGFloat)addNotes:(NSArray *)notes to:(UIView *)card y:(CGFloat)y inner:(CGFloat)inner {
    if (!notes || notes.count == 0) return y;
    y += 10.0f;
    y = [self addText:TR(@"Release notes", @"Note de lansare") font:TRFont(13.0f, YES) color:TRTextDark() to:card x:14.0f y:y width:inner];
    y += 3.0f;
    for (id note in notes) {
        NSString *line = [@"• " stringByAppendingString:TRString(note)];
        y = [self addText:line font:TRFont(11.0f, NO) color:TRRGB(85, 85, 85) to:card x:14.0f y:y width:inner];
    }
    return y;
}

- (void)addHistoryCard:(NSArray *)history width:(CGFloat)w inner:(CGFloat)inner {
    UIView *card = [self newCard];
    CGFloat y = 14.0f;
    y = [self addText:TR(@"Version history", @"Istoricul versiunilor") font:TRFont(15.0f, YES) color:TRTextDark() to:card x:14.0f y:y width:inner];
    if (history.count == 0) {
        y += 6.0f;
        y = [self addText:TR(@"No builds published yet.", @"Nu este publicată încă nicio versiune.") font:TRFont(12.0f, NO) color:TRTextMuted() to:card x:14.0f y:y width:inner];
    }
    for (id item in history) {
        if (![item isKindOfClass:[NSDictionary class]]) continue;
        NSDictionary *h = (NSDictionary *)item;
        NSMutableString *platforms = [NSMutableString string];
        for (id p in TRArr(h, @"platforms")) {
            if (platforms.length > 0) [platforms appendString:@", "];
            [platforms appendString:TRString(p)];
        }
        NSString *line = [NSString stringWithFormat:@"v%@ · %@%@%@", TRStr(h, @"version"), TRStr(h, @"releasedAt"), platforms.length > 0 ? @" · " : @"", platforms];
        y += 8.0f;
        y = [self addText:line font:TRFont(12.0f, YES) color:TRRGB(68, 68, 68) to:card x:14.0f y:y width:inner];
        for (id note in TRArr(h, @"notes")) {
            y = [self addText:[@"• " stringByAppendingString:TRString(note)] font:TRFont(11.0f, NO) color:TRRGB(102, 102, 102) to:card x:14.0f y:y width:inner];
        }
    }
    [self finishCard:card bottom:y];
}

#pragma mark - Account

- (void)renderAccount {
    CGFloat inner = _scroll.bounds.size.width - 52.0f;
    TriloraStore *store = [TriloraStore shared];
    NSDictionary *u = store.currentUser;
    if (!u) {
        UIView *card = [self newCard];
        CGFloat y = 14.0f;
        y = [self addText:TR(@"My TRILORA account", @"Contul meu TRILORA") font:TRFont(21.0f, YES) color:TRTextDark() to:card x:14.0f y:y width:inner];
        y += 6.0f;
        y = [self addText:TR(@"You are not signed in.", @"Nu ești conectat.") font:TRFont(13.0f, NO) color:TRRGB(68, 68, 68) to:card x:14.0f y:y width:inner];
        y += 8.0f;
        UIButton *signIn = TRButton(TR(@"Sign in / Create account", @"Intră în cont / Creează cont"), TRGreen(), [UIColor whiteColor], 13.0f);
        [signIn addTarget:self action:@selector(openAuth) forControlEvents:UIControlEventTouchUpInside];
        [self addButton:signIn to:card x:14.0f y:&y width:inner];
        UIButton *srv = TROutlineButton(TR(@"Change server", @"Schimbă serverul"), TRTextDark(), TRRGB(154, 154, 154), self, @selector(showServer));
        [self addButton:srv to:card x:14.0f y:&y width:inner];
        y = [self addText:[NSString stringWithFormat:TR(@"Server: %@", @"Server: %@"), TRServerURL()] font:TRFont(11.0f, NO) color:TRTextMuted() to:card x:14.0f y:y width:inner];
        [self finishCard:card bottom:y];
        return;
    }

    UIView *head = [self newCard];
    CGFloat y = 14.0f;
    y = [self addText:TRStr(u, @"name") font:TRFont(21.0f, YES) color:TRTextDark() to:head x:14.0f y:y width:inner];
    y += 4.0f;
    y = [self addText:[NSString stringWithFormat:@"%@: @%@", TR(@"Signed in as", @"Conectat ca"), TRStr(u, @"username")] font:TRFont(12.0f, NO) color:TRRGB(102, 102, 102) to:head x:14.0f y:y width:inner];
    NSString *email = TRStr(u, @"email");
    if (email.length > 0) y = [self addText:[@"Email: " stringByAppendingString:email] font:TRFont(12.0f, NO) color:TRRGB(102, 102, 102) to:head x:14.0f y:y width:inner];
    [self finishCard:head bottom:y];

    UIView *status = [self newCard];
    y = 14.0f;
    y = [self addText:TR(@"Status", @"Stare") font:TRFont(15.0f, YES) color:TRTextDark() to:status x:14.0f y:y width:inner];
    BOOL verified = TRBool(u, @"verified");
    y += 6.0f;
    NSString *verifiedLine = [NSString stringWithFormat:@"%@: %@", TR(@"Email verified", @"Email verificat"), TR(verified ? @"Yes" : @"No", verified ? @"Da" : @"Nu")];
    y = [self addText:verifiedLine font:TRFont(13.0f, YES) color:(verified ? TRRGB(75, 122, 0) : TRRGB(160, 90, 0)) to:status x:14.0f y:y width:inner];
    if (!verified) {
        y += 3.0f;
        y = [self addText:TR(@"Email not verified. Finish verification on the website account page.", @"Emailul nu este verificat. Finalizează verificarea pe pagina de cont a site-ului.") font:TRFont(12.0f, NO) color:TRRGB(102, 102, 102) to:status x:14.0f y:y width:inner];
    }
    y += 4.0f;
    NSString *role = TRStr(u, @"role");
    y = [self addText:[NSString stringWithFormat:TR(@"Role: %@", @"Rol: %@"), role.length > 0 ? role : @"user"] font:TRFont(12.0f, NO) color:TRRGB(102, 102, 102) to:status x:14.0f y:y width:inner];
    y = [self addText:[NSString stringWithFormat:TR(@"Server: %@", @"Server: %@"), TRServerURL()] font:TRFont(11.0f, NO) color:TRTextMuted() to:status x:14.0f y:y width:inner];
    y += 8.0f;
    UIButton *srv = TROutlineButton(TR(@"Change server", @"Schimbă serverul"), TRTextDark(), TRRGB(154, 154, 154), self, @selector(showServer));
    [self addButton:srv to:status x:14.0f y:&y width:inner];
    [self finishCard:status bottom:y];

    UIView *actions = [self newCard];
    y = 14.0f;
    UIButton *web = TRButton(TR(@"Open account page on website", @"Deschide pagina de cont pe site"), TRGreen(), [UIColor whiteColor], 13.0f);
    [web addTarget:self action:@selector(openAccountWeb) forControlEvents:UIControlEventTouchUpInside];
    [self addButton:web to:actions x:14.0f y:&y width:inner];
    UIButton *out = TRButton(TR(@"Sign out", @"Ieși din cont"), TRPink(), [UIColor whiteColor], 13.0f);
    [out addTarget:self action:@selector(signOutTapped) forControlEvents:UIControlEventTouchUpInside];
    [self addButton:out to:actions x:14.0f y:&y width:inner];
    [self finishCard:actions bottom:y];
}

#pragma mark - Actions

- (void)downloadAndroid {
    [self openURLString:_androidURL];
}
- (void)downloadIos {
    [self openURLString:_iosURL];
}
- (void)openURLString:(NSString *)urlString {
    NSURL *url = urlString.length > 0 ? [NSURL URLWithString:urlString] : nil;
    if (!url || ![[UIApplication sharedApplication] canOpenURL:url]) {
        TRAlert(@"TRILORA", TR(@"No app can open this link.", @"Nicio aplicație nu poate deschide acest link."));
        return;
    }
    [[UIApplication sharedApplication] openURL:url];
}

- (void)openAuth {
    [self.navigationController pushViewController:[[TriloraAuthViewController alloc] init] animated:YES];
}

- (void)openAccountWeb {
    [self openURLString:[TRServerOrigin() stringByAppendingString:@"/#/account"]];
}

- (void)signOutTapped {
    NSString *token = TRToken();
    [[TriloraStore shared] clearSession];
    [TriloraImageLoader clearCache];
    if (token.length > 0) {
        [[TriloraApi shared] postWithToken:token path:@"/auth/logout" body:[NSDictionary dictionary] completion:^(id json, NSError *error) {}];
    }
    UINavigationController *nav = self.navigationController;
    [nav setViewControllers:[NSArray arrayWithObject:[[TriloraMainViewController alloc] init]] animated:YES];
    TRAlert(@"TRILORA", TR(@"You are signed out.", @"Ai ieșit din cont."));
}

- (void)showServer {
    TRShowServerAlert(self);
}

- (void)serverChanged {
    [TriloraImageLoader clearCache];
    [self rebuild];
}

- (void)goBack {
    [self.navigationController popViewControllerAnimated:YES];
}

- (void)alertView:(UIAlertView *)alertView clickedButtonAtIndex:(NSInteger)buttonIndex {
    if (alertView.tag != 900) return;
    if (buttonIndex == alertView.cancelButtonIndex) return;
    if (TRHandleServerAlert(alertView)) [self serverChanged];
}

- (BOOL)shouldAutorotateToInterfaceOrientation:(UIInterfaceOrientation)orientation {
    return orientation == UIInterfaceOrientationPortrait;
}

@end
