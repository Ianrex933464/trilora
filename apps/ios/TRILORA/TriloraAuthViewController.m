#import "TriloraViewControllers.h"
#import "TriloraConfig.h"
#import "TriloraApi.h"

@implementation TriloraAuthViewController {
    UIScrollView *_scroll;
    UIView *_loginBox;
    UIView *_registerBox;
    UITextField *_identifier;
    UITextField *_loginPassword;
    UITextField *_regUsername;
    UITextField *_regName;
    UITextField *_regEmail;
    UITextField *_regPassword;
    UITextField *_regConfirm;
    UIButton *_loginBtn;
    UIButton *_registerBtn;
    UIButton *_demoBtn;
    UIButton *_langBtn;
    UILabel *_errorLabel;
    UILabel *_serverLabel;
    BOOL _registerMode;
    BOOL _busy;
}

- (void)viewDidLoad {
    [super viewDidLoad];
    self.view.backgroundColor = TRFeedBG();
    CGFloat w = self.view.bounds.size.width;
    CGFloat h = self.view.bounds.size.height;
    _registerMode = NO;
    _busy = NO;

    UIView *bar = [[UIView alloc] initWithFrame:CGRectMake(0.0f, 0.0f, w, 44.0f)];
    bar.backgroundColor = TRGreen();
    [self.view addSubview:bar];
    UIButton *back = TRBarButton(@"←", self, @selector(goBack));
    back.frame = CGRectMake(4.0f, 6.0f, 40.0f, 32.0f);
    back.titleLabel.font = TRFont(22.0f, YES);
    [bar addSubview:back];
    UILabel *logo = TRLabel(@"trilora", TRFont(22.0f, YES), [UIColor whiteColor]);
    logo.frame = CGRectMake(46.0f, 8.0f, 140.0f, 28.0f);
    [bar addSubview:logo];
    _langBtn = TROutlineButton(TRIsRo() ? @"EN" : @"RO", [UIColor whiteColor], [UIColor colorWithWhite:1.0f alpha:0.7f], self, @selector(toggleLang));
    _langBtn.frame = CGRectMake(w - 52.0f, 7.0f, 44.0f, 30.0f);
    [bar addSubview:_langBtn];

    _scroll = [[UIScrollView alloc] initWithFrame:CGRectMake(0.0f, 44.0f, w, h - 44.0f)];
    _scroll.backgroundColor = TRFeedBG();
    [self.view addSubview:_scroll];

    CGFloat cardX = 12.0f;
    CGFloat cardW = w - 24.0f;
    CGFloat innerX = 14.0f;
    CGFloat innerW = cardW - 28.0f;
    UIView *card = [[UIView alloc] initWithFrame:CGRectMake(cardX, 10.0f, cardW, 494.0f)];
    card.backgroundColor = [UIColor whiteColor];
    card.layer.borderWidth = 1.0f;
    card.layer.borderColor = [TRRGB(210, 210, 210) CGColor];
    card.layer.cornerRadius = 2.0f;
    [_scroll addSubview:card];

    UILabel *title = TRLabel(TR(@"Sign in / Sign up", @"Intră în cont / Creează cont"), TRFont(20.0f, YES), TRTextDark());
    title.frame = CGRectMake(innerX, 12.0f, innerW, 28.0f);
    [card addSubview:title];
    UILabel *subtitle = TRLabel(TR(@"One TRILORA account works on this app, on the website and on every TRILORA server.", @"Un singur cont TRILORA funcționează în această aplicație, pe site și pe orice server TRILORA."), TRFont(12.0f, NO), TRTextMid());
    subtitle.frame = CGRectMake(innerX, 40.0f, innerW, 32.0f);
    [card addSubview:subtitle];

    UISegmentedControl *segment = [[UISegmentedControl alloc] initWithItems:[NSArray arrayWithObjects:TR(@"Sign in", @"Intră în cont"), TR(@"Create account", @"Creează cont"), nil]];
    segment.frame = CGRectMake(innerX, 78.0f, innerW, 30.0f);
    segment.selectedSegmentIndex = 0;
    [segment addTarget:self action:@selector(modeChanged:) forControlEvents:UIControlEventValueChanged];
    [card addSubview:segment];

    _loginBox = [[UIView alloc] initWithFrame:CGRectMake(innerX, 118.0f, innerW, 222.0f)];
    [card addSubview:_loginBox];
    _identifier = [self fieldIn:_loginBox y:0 placeholder:TR(@"Username or email", @"Nume de utilizator sau email") secure:NO email:NO];
    _loginPassword = [self fieldIn:_loginBox y:46.0f placeholder:TR(@"Password", @"Parolă") secure:YES email:NO];
    _loginBtn = TRButton(TR(@"Sign in", @"Intră în cont"), TRGreen(), [UIColor whiteColor], 14.0f);
    _loginBtn.frame = CGRectMake(0.0f, 94.0f, innerW, 40.0f);
    [_loginBtn addTarget:self action:@selector(loginTapped) forControlEvents:UIControlEventTouchUpInside];
    [_loginBox addSubview:_loginBtn];
    _demoBtn = TRButton(TR(@"Use the demo account (andrei)", @"Folosește contul demo (andrei)"), TRRGB(244, 244, 244), TRTextDark(), 13.0f);
    _demoBtn.layer.borderColor = [TRRGB(154, 154, 154) CGColor];
    _demoBtn.frame = CGRectMake(0.0f, 142.0f, innerW, 38.0f);
    [_demoBtn addTarget:self action:@selector(demoTapped) forControlEvents:UIControlEventTouchUpInside];
    [_loginBox addSubview:_demoBtn];
    UILabel *demoHint = TRLabel(TR(@"Demo account: andrei / trilora2009", @"Cont demo: andrei / trilora2009"), TRFont(11.0f, NO), TRTextMuted());
    demoHint.textAlignment = UITextAlignmentCenter;
    demoHint.frame = CGRectMake(0.0f, 186.0f, innerW, 18.0f);
    [_loginBox addSubview:demoHint];

    _registerBox = [[UIView alloc] initWithFrame:CGRectMake(innerX, 118.0f, innerW, 322.0f)];
    _registerBox.hidden = YES;
    [card addSubview:_registerBox];
    _regUsername = [self fieldIn:_registerBox y:0.0f placeholder:TR(@"Username", @"Nume de utilizator") secure:NO email:NO];
    _regName = [self fieldIn:_registerBox y:46.0f placeholder:TR(@"Display name", @"Nume afișat") secure:NO email:NO];
    _regEmail = [self fieldIn:_registerBox y:92.0f placeholder:@"Email" secure:NO email:YES];
    _regPassword = [self fieldIn:_registerBox y:138.0f placeholder:TR(@"Password", @"Parolă") secure:YES email:NO];
    _regConfirm = [self fieldIn:_registerBox y:184.0f placeholder:TR(@"Confirm password", @"Confirmă parola") secure:YES email:NO];
    UILabel *regHint = TRLabel(TR(@"New accounts can browse and upload at once. Email verification can be finished on the website account page.", @"Conturile noi pot naviga și încărca imediat. Verificarea emailului se poate finaliza pe pagina de cont a site-ului."), TRFont(11.0f, NO), TRTextMuted());
    regHint.frame = CGRectMake(0.0f, 228.0f, innerW, 28.0f);
    [_registerBox addSubview:regHint];
    _registerBtn = TRButton(TR(@"Create account", @"Creează cont"), TRGreen(), [UIColor whiteColor], 14.0f);
    _registerBtn.frame = CGRectMake(0.0f, 264.0f, innerW, 40.0f);
    [_registerBtn addTarget:self action:@selector(registerTapped) forControlEvents:UIControlEventTouchUpInside];
    [_registerBox addSubview:_registerBtn];

    _errorLabel = TRLabel(@"", TRFont(12.0f, NO), TRRGB(200, 32, 32));
    _errorLabel.frame = CGRectMake(innerX, 462.0f, innerW, 24.0f);
    _errorLabel.hidden = YES;
    [card addSubview:_errorLabel];

    _serverLabel = TRLabel([NSString stringWithFormat:TR(@"Server: %@", @"Server: %@"), TRServerURL()], TRFont(11.0f, NO), TRTextMid());
    _serverLabel.textAlignment = UITextAlignmentCenter;
    _serverLabel.frame = CGRectMake(12.0f, 514.0f, w - 24.0f, 18.0f);
    [_scroll addSubview:_serverLabel];
    UIButton *changeServer = TRButton(TR(@"Change server", @"Schimbă serverul"), [UIColor clearColor], TRGreenDark(), 12.0f);
    changeServer.layer.borderWidth = 0.0f;
    changeServer.frame = CGRectMake((w - 160.0f) / 2.0f, 536.0f, 160.0f, 34.0f);
    [changeServer addTarget:self action:@selector(showServer) forControlEvents:UIControlEventTouchUpInside];
    [_scroll addSubview:changeServer];

    UILabel *more = TRLabel(TR(@"More:", @"Mai mult:"), TRFont(12.0f, NO), TRTextMuted());
    more.textAlignment = UITextAlignmentCenter;
    more.frame = CGRectMake(12.0f, 578.0f, w - 24.0f, 18.0f);
    [_scroll addSubview:more];
    UIButton *faq = TRButton(@"FAQ", [UIColor clearColor], TRGreenDark(), 12.0f);
    faq.layer.borderWidth = 0.0f;
    faq.frame = CGRectMake(w / 2.0f - 148.0f, 598.0f, 84.0f, 32.0f);
    [faq addTarget:self action:@selector(openFaq) forControlEvents:UIControlEventTouchUpInside];
    [_scroll addSubview:faq];
    UIButton *downloads = TRButton(TR(@"DOWNLOADS", @"DESCĂRCĂRI"), [UIColor clearColor], TRGreenDark(), 12.0f);
    downloads.layer.borderWidth = 0.0f;
    downloads.frame = CGRectMake(w / 2.0f - 66.0f, 598.0f, 116.0f, 32.0f);
    [downloads addTarget:self action:@selector(openDownloads) forControlEvents:UIControlEventTouchUpInside];
    [_scroll addSubview:downloads];
    UIButton *rules = TRButton(TR(@"RULES", @"REGULI"), [UIColor clearColor], TRGreenDark(), 12.0f);
    rules.layer.borderWidth = 0.0f;
    rules.frame = CGRectMake(w / 2.0f + 52.0f, 598.0f, 96.0f, 32.0f);
    [rules addTarget:self action:@selector(openRules) forControlEvents:UIControlEventTouchUpInside];
    [_scroll addSubview:rules];

    _scroll.contentSize = CGSizeMake(w, 650.0f);
}

- (UITextField *)fieldIn:(UIView *)box y:(CGFloat)y placeholder:(NSString *)placeholder secure:(BOOL)secure email:(BOOL)email {
    UITextField *field = [[UITextField alloc] initWithFrame:CGRectMake(0.0f, y, box.bounds.size.width, 38.0f)];
    field.borderStyle = UITextBorderStyleRoundedRect;
    field.font = TRFont(14.0f, NO);
    field.textColor = TRTextDark();
    field.placeholder = placeholder;
    field.secureTextEntry = secure;
    field.autocorrectionType = UITextAutocorrectionTypeNo;
    field.autocapitalizationType = email ? UITextAutocapitalizationTypeNone : UITextAutocapitalizationTypeNone;
    field.keyboardType = email ? UIKeyboardTypeEmailAddress : UIKeyboardTypeDefault;
    field.returnKeyType = UIReturnKeyDone;
    [box addSubview:field];
    return field;
}

- (void)modeChanged:(UISegmentedControl *)segment {
    _registerMode = (segment.selectedSegmentIndex == 1);
    _loginBox.hidden = _registerMode;
    _registerBox.hidden = !_registerMode;
    _errorLabel.hidden = YES;
}

- (void)showError:(NSString *)message {
    _errorLabel.text = message ? message : @"";
    _errorLabel.hidden = _errorLabel.text.length == 0;
}

- (void)setBusy:(BOOL)busy {
    _busy = busy;
    self.view.userInteractionEnabled = !busy;
}

- (void)loginTapped {
    if (_busy) return;
    NSString *identifier = [_identifier.text stringByTrimmingCharactersInSet:[NSCharacterSet whitespaceAndNewlineCharacterSet]];
    NSString *password = _loginPassword.text;
    if (identifier.length == 0 || password.length == 0) {
        [self showError:TR(@"Fill in all required fields.", @"Completează toate câmpurile obligatorii.")];
        return;
    }
    [self showError:nil];
    [self setBusy:YES];
    NSDictionary *body = [NSDictionary dictionaryWithObjectsAndKeys:identifier, @"identifier", password, @"password", nil];
    [[TriloraApi shared] postPublic:@"/auth/login" body:body completion:^(id json, NSError *error) {
        [self setBusy:NO];
        if (!error && [json isKindOfClass:[NSDictionary class]]) [self finishAuth:(NSDictionary *)json];
        else [self showError:[self messageForError:error]];
    }];
}

- (void)registerTapped {
    if (_busy) return;
    NSString *username = [_regUsername.text stringByTrimmingCharactersInSet:[NSCharacterSet whitespaceAndNewlineCharacterSet]];
    NSString *name = [_regName.text stringByTrimmingCharactersInSet:[NSCharacterSet whitespaceAndNewlineCharacterSet]];
    NSString *email = [_regEmail.text stringByTrimmingCharactersInSet:[NSCharacterSet whitespaceAndNewlineCharacterSet]];
    NSString *password = _regPassword.text;
    NSString *confirm = _regConfirm.text;
    if (username.length == 0 || name.length == 0 || email.length == 0 || password.length == 0) {
        [self showError:TR(@"Fill in all required fields.", @"Completează toate câmpurile obligatorii.")];
        return;
    }
    if (password.length < 6) {
        [self showError:TR(@"Password must have at least 6 characters.", @"Parola trebuie să aibă cel puțin 6 caractere.")];
        return;
    }
    if (![password isEqualToString:confirm]) {
        [self showError:TR(@"Passwords do not match.", @"Parolele nu coincid.")];
        return;
    }
    [self showError:nil];
    [self setBusy:YES];
    NSDictionary *body = [NSDictionary dictionaryWithObjectsAndKeys:username, @"username", name, @"name", email, @"email", password, @"password", nil];
    [[TriloraApi shared] postPublic:@"/auth/register" body:body completion:^(id json, NSError *error) {
        [self setBusy:NO];
        if (!error && [json isKindOfClass:[NSDictionary class]]) [self finishAuth:(NSDictionary *)json];
        else [self showError:[self messageForError:error]];
    }];
}

- (void)demoTapped {
    if (_busy) return;
    [self showError:nil];
    [self setBusy:YES];
    [[TriloraApi shared] postPublic:@"/auth/demo" body:[NSDictionary dictionary] completion:^(id json, NSError *error) {
        [self setBusy:NO];
        if (!error && [json isKindOfClass:[NSDictionary class]]) [self finishAuth:(NSDictionary *)json];
        else [self showError:[self messageForError:error]];
    }];
}

- (void)finishAuth:(NSDictionary *)payload {
    [[TriloraStore shared] applyPayload:payload];
    [TriloraImageLoader clearCache];
    UINavigationController *nav = self.navigationController;
    [nav setViewControllers:[NSArray arrayWithObject:[[TriloraMainViewController alloc] init]] animated:YES];
}

- (NSString *)messageForError:(NSError *)error {
    if (!error) return TR(@"Something went wrong. Try again.", @"Ceva nu a funcționat. Încearcă din nou.");
    NSString *message = error.localizedDescription ? error.localizedDescription : @"";
    NSString *lower = [message lowercaseString];
    if (error.code == 401) return TR(@"Wrong username or password.", @"Nume de utilizator sau parolă greșită.");
    if (error.code == 409 || [lower rangeOfString:@"already"].location != NSNotFound || [lower rangeOfString:@"taken"].location != NSNotFound) {
        return TR(@"That username or email is already in use. Try another one.", @"Acest nume de utilizator sau email este deja folosit. Încearcă altul.");
    }
    if ([error.domain isEqualToString:NSURLErrorDomain] || (error.code == 0 && [error.domain isEqualToString:@"TriloraApi"])) {
        return TR(@"Cannot reach the TRILORA server. Check your connection and the server URL.", @"Serverul TRILORA nu răspunde. Verifică conexiunea și adresa serverului.");
    }
    return message.length > 0 ? message : TR(@"The server could not complete the request. Try again.", @"Serverul nu a putut finaliza cererea. Încearcă din nou.");
}

- (void)goBack {
    [self.navigationController popViewControllerAnimated:YES];
}

- (void)showServer {
    TRShowServerAlert(self);
}

- (void)alertView:(UIAlertView *)alertView clickedButtonAtIndex:(NSInteger)buttonIndex {
    if (alertView.tag != 900) return;
    if (buttonIndex == alertView.cancelButtonIndex) return;
    if (TRHandleServerAlert(alertView)) {
        _serverLabel.text = [NSString stringWithFormat:TR(@"Server: %@", @"Server: %@"), TRServerURL()];
        [self showError:nil];
    }
}

- (void)openInfoPage:(NSString *)page {
    [self.navigationController pushViewController:[[TriloraInfoViewController alloc] initWithPage:page] animated:YES];
}
- (void)openFaq { [self openInfoPage:@"faq"]; }
- (void)openDownloads { [self openInfoPage:@"downloads"]; }
- (void)openRules { [self openInfoPage:@"rules"]; }

- (void)toggleLang {
    TRSetLang(TRIsRo() ? @"en" : @"ro");
    UINavigationController *nav = self.navigationController;
    NSMutableArray *stack = [NSMutableArray arrayWithArray:nav.viewControllers];
    if (stack.count > 0) [stack removeLastObject];
    [stack addObject:[[TriloraAuthViewController alloc] init]];
    [nav setViewControllers:stack animated:NO];
}

- (BOOL)shouldAutorotateToInterfaceOrientation:(UIInterfaceOrientation)orientation {
    return orientation == UIInterfaceOrientationPortrait;
}

@end
