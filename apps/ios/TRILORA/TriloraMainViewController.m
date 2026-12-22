#import "TriloraViewControllers.h"
#import "TriloraConfig.h"
#import "TriloraApi.h"

// Native home screen: green action bar, Feed / Friends / Account tabs, white feed cards,
// category filter bar, round upload button, friends grid and profile cover.
@implementation TriloraMainViewController {
    UIView *_topBar;
    UIView *_tabsBar;
    UIView *_bottomBar;
    UIView *_content;
    UIButton *_searchBtn;
    UIButton *_menuBtn;
    UIButton *_tabFeedBtn;
    UIButton *_tabFriendsBtn;
    UIButton *_tabAccountBtn;
    UIView *_underline;
    NSArray *_filterButtons;
    UITableView *_feedTable;
    UITableView *_accountTable;
    UIScrollView *_friendsScroll;
    UIButton *_gateButton;
    UIActivityIndicatorView *_spinner;
    UIButton *_fab;

    NSString *_currentTab;
    NSString *_currentFilter;
    NSString *_searchQuery;
    NSString *_profileUserId;
    NSString *_gateMode;
    NSArray *_feedItems;
    NSArray *_accountItems;
    NSArray *_menuTitles;
    BOOL _loading;
    BOOL _offline;
}

- (void)viewDidLoad {
    [super viewDidLoad];
    self.view.backgroundColor = TRFeedBG();
    _currentTab = @"feed";
    _currentFilter = @"all";
    _searchQuery = @"";
    _profileUserId = @"";
    _gateMode = @"";
    _feedItems = [NSArray array];
    _accountItems = [NSArray array];

    _topBar = [[UIView alloc] initWithFrame:CGRectZero];
    _topBar.backgroundColor = TRGreen();
    [self.view addSubview:_topBar];

    UILabel *logo = TRLabel(@"trilora", TRFont(24.0f, YES), [UIColor whiteColor]);
    logo.shadowColor = [UIColor colorWithWhite:0.0f alpha:0.3f];
    logo.shadowOffset = CGSizeMake(1.0f, 2.0f);
    logo.tag = 101;
    [_topBar addSubview:logo];

    _searchBtn = TRBarButton(TR(@"Search", @"Caută"), self, @selector(searchTapped));
    _searchBtn.tag = 102;
    [_topBar addSubview:_searchBtn];
    _menuBtn = TRBarButton(TR(@"MENU", @"MENIU"), self, @selector(menuTapped));
    _menuBtn.tag = 103;
    [_topBar addSubview:_menuBtn];

    _tabsBar = [[UIView alloc] initWithFrame:CGRectZero];
    _tabsBar.backgroundColor = [UIColor whiteColor];
    _tabsBar.layer.borderWidth = 1.0f;
    _tabsBar.layer.borderColor = [TRRGB(204, 204, 204) CGColor];
    [self.view addSubview:_tabsBar];

    _tabFeedBtn = [self tabButtonWithTitle:TR(@"Feed", @"Feed") tag:0];
    _tabFriendsBtn = [self tabButtonWithTitle:TR(@"Friends", @"Prieteni") tag:1];
    _tabAccountBtn = [self tabButtonWithTitle:TR(@"Account", @"Cont") tag:2];
    [_tabsBar addSubview:_tabFeedBtn];
    [_tabsBar addSubview:_tabFriendsBtn];
    [_tabsBar addSubview:_tabAccountBtn];
    _underline = [[UIView alloc] initWithFrame:CGRectZero];
    _underline.backgroundColor = TRGreen();
    [_tabsBar addSubview:_underline];

    _content = [[UIView alloc] initWithFrame:CGRectZero];
    _content.backgroundColor = TRFeedBG();
    _content.clipsToBounds = YES;
    [self.view addSubview:_content];

    _feedTable = [[UITableView alloc] initWithFrame:CGRectZero style:UITableViewStylePlain];
    _feedTable.backgroundColor = TRFeedBG();
    _feedTable.separatorStyle = UITableViewCellSeparatorStyleNone;
    _feedTable.rowHeight = 252.0f;
    _feedTable.dataSource = self;
    _feedTable.delegate = self;
    [_content addSubview:_feedTable];

    _accountTable = [[UITableView alloc] initWithFrame:CGRectZero style:UITableViewStylePlain];
    _accountTable.backgroundColor = TRFeedBG();
    _accountTable.separatorStyle = UITableViewCellSeparatorStyleNone;
    _accountTable.rowHeight = 252.0f;
    _accountTable.dataSource = self;
    _accountTable.delegate = self;
    _accountTable.hidden = YES;
    [_content addSubview:_accountTable];

    _friendsScroll = [[UIScrollView alloc] initWithFrame:CGRectZero];
    _friendsScroll.backgroundColor = TRFriendsBG();
    _friendsScroll.hidden = YES;
    [_content addSubview:_friendsScroll];

    _gateButton = [UIButton buttonWithType:UIButtonTypeCustom];
    _gateButton.backgroundColor = TRFeedBG();
    [_gateButton setTitleColor:TRTextMid() forState:UIControlStateNormal];
    [_gateButton setTitleColor:TRGreenDark() forState:UIControlStateNormal];
    _gateButton.titleLabel.font = TRFont(14.0f, YES);
    _gateButton.titleLabel.numberOfLines = 0;
    _gateButton.titleLabel.lineBreakMode = UILineBreakModeWordWrap;
    _gateButton.titleLabel.textAlignment = UITextAlignmentCenter;
    _gateButton.contentEdgeInsets = UIEdgeInsetsMake(20.0f, 26.0f, 20.0f, 26.0f);
    [_gateButton addTarget:self action:@selector(gateTapped) forControlEvents:UIControlEventTouchUpInside];
    _gateButton.hidden = YES;
    [_content addSubview:_gateButton];

    _spinner = [[UIActivityIndicatorView alloc] initWithActivityIndicatorStyle:UIActivityIndicatorViewStyleGray];
    _spinner.hidesWhenStopped = YES;
    [_content addSubview:_spinner];

    _bottomBar = [[UIView alloc] initWithFrame:CGRectZero];
    _bottomBar.backgroundColor = TRRGB(244, 244, 244);
    _bottomBar.layer.borderWidth = 1.0f;
    _bottomBar.layer.borderColor = [TRRGB(199, 199, 199) CGColor];
    [self.view addSubview:_bottomBar];
    NSArray *filterTitles = [NSArray arrayWithObjects:TR(@"All", @"Toate"), @"Video", TR(@"Music", @"Muzică"), TR(@"Images", @"Imagini"), nil];
    NSMutableArray *buttons = [NSMutableArray array];
    for (NSUInteger i = 0; i < filterTitles.count; i++) {
        UIButton *b = [UIButton buttonWithType:UIButtonTypeCustom];
        [b setTitle:[filterTitles objectAtIndex:i] forState:UIControlStateNormal];
        [b.titleLabel setFont:TRFont(12.0f, YES)];
        b.tag = (NSInteger)i;
        [b addTarget:self action:@selector(filterChosen:) forControlEvents:UIControlEventTouchUpInside];
        [_bottomBar addSubview:b];
        [buttons addObject:b];
    }
    _filterButtons = buttons;

    _fab = [UIButton buttonWithType:UIButtonTypeCustom];
    [_fab setTitle:@"+" forState:UIControlStateNormal];
    [_fab setTitleColor:[UIColor whiteColor] forState:UIControlStateNormal];
    _fab.titleLabel.font = TRFont(28.0f, YES);
    _fab.backgroundColor = TRGreen();
    _fab.layer.cornerRadius = 27.0f;
    _fab.layer.borderWidth = 2.0f;
    _fab.layer.borderColor = [TRGreenDark() CGColor];
    [_fab addTarget:self action:@selector(uploadTapped) forControlEvents:UIControlEventTouchUpInside];
    [self.view addSubview:_fab];

    [self layoutFrames];
    [self updateTabs];
    [self updateFilters];
}

- (UIButton *)tabButtonWithTitle:(NSString *)title tag:(NSInteger)tag {
    UIButton *b = [UIButton buttonWithType:UIButtonTypeCustom];
    [b setTitle:title forState:UIControlStateNormal];
    [b.titleLabel setFont:TRFont(12.0f, YES)];
    b.tag = tag;
    [b addTarget:self action:@selector(tabChosen:) forControlEvents:UIControlEventTouchUpInside];
    return b;
}

- (void)viewDidLayoutSubviews {
    [super viewDidLayoutSubviews];
    [self layoutFrames];
}

- (void)layoutFrames {
    CGFloat w = self.view.bounds.size.width;
    CGFloat h = self.view.bounds.size.height;
    _topBar.frame = CGRectMake(0.0f, 0.0f, w, 44.0f);
    UIView *logo = [_topBar viewWithTag:101];
    logo.frame = CGRectMake(10.0f, 6.0f, 150.0f, 32.0f);
    UIView *search = [_topBar viewWithTag:102];
    search.frame = CGRectMake(w - 118.0f, 6.0f, 54.0f, 32.0f);
    UIView *menu = [_topBar viewWithTag:103];
    menu.frame = CGRectMake(w - 60.0f, 6.0f, 54.0f, 32.0f);

    _tabsBar.frame = CGRectMake(0.0f, 44.0f, w, 36.0f);
    CGFloat tw = w / 3.0f;
    _tabFeedBtn.frame = CGRectMake(0.0f, 0.0f, tw, 34.0f);
    _tabFriendsBtn.frame = CGRectMake(tw, 0.0f, tw, 34.0f);
    _tabAccountBtn.frame = CGRectMake(tw * 2.0f, 0.0f, tw, 34.0f);
    _underline.frame = CGRectMake(0.0f, 34.0f, tw, 2.0f);

    _content.frame = CGRectMake(0.0f, 80.0f, w, h - 122.0f);
    _feedTable.frame = _content.bounds;
    _accountTable.frame = _content.bounds;
    _friendsScroll.frame = _content.bounds;
    _gateButton.frame = _content.bounds;
    _spinner.center = CGPointMake(_content.bounds.size.width / 2.0f, _content.bounds.size.height / 2.0f);

    _bottomBar.frame = CGRectMake(0.0f, h - 42.0f, w, 42.0f);
    CGFloat fw = w / 4.0f;
    for (NSUInteger i = 0; i < _filterButtons.count; i++) {
        UIButton *b = [_filterButtons objectAtIndex:i];
        b.frame = CGRectMake(fw * i, 0.0f, fw, 42.0f);
    }
    _fab.frame = CGRectMake(w - 68.0f, h - 42.0f - 66.0f, 54.0f, 54.0f);
}

- (void)viewWillAppear:(BOOL)animated {
    [super viewWillAppear:animated];
    [self refreshData:NO];
}

- (void)refreshData:(BOOL)userAsked {
    if (_loading) return;
    _loading = YES;
    [_spinner startAnimating];
    [self loadBootstrapRetried:NO userAsked:userAsked];
}

- (void)loadBootstrapRetried:(BOOL)retried userAsked:(BOOL)userAsked {
    NSString *before = TRToken();
    [[TriloraApi shared] get:@"/bootstrap" completion:^(id json, NSError *error) {
        if (error && error.code == 401 && before.length > 0 && !retried) {
            TRSetToken(nil);
            [self loadBootstrapRetried:YES userAsked:userAsked];
            return;
        }
        _loading = NO;
        [_spinner stopAnimating];
        if (!error && [json isKindOfClass:[NSDictionary class]]) {
            _offline = NO;
            [[TriloraStore shared] applyPayload:(NSDictionary *)json];
            [self render];
            if (userAsked) TRAlert(@"TRILORA", TR(@"TRILORA is up to date.", @"TRILORA este actualizat."));
        } else {
            _offline = YES;
            if ([TriloraStore shared].loaded) {
                [self render];
            } else {
                _fab.hidden = YES;
                [self showGate:TR(@"Cannot reach the TRILORA server. Check your connection and the server URL in MENU -> Server settings.", @"Serverul TRILORA nu răspunde. Verifică conexiunea și adresa serverului din MENIU -> Setări server.") mode:@"server"];
            }
        }
    }];
}

- (void)updateTabs {
    BOOL feed = [_currentTab isEqualToString:@"feed"];
    BOOL friends = [_currentTab isEqualToString:@"friends"];
    BOOL profile = [_currentTab isEqualToString:@"profile"];
    [_tabFeedBtn setTitleColor:(feed ? TRGreenDark() : TRTextMuted()) forState:UIControlStateNormal];
    [_tabFriendsBtn setTitleColor:(friends ? TRGreenDark() : TRTextMuted()) forState:UIControlStateNormal];
    [_tabAccountBtn setTitleColor:(profile ? TRGreenDark() : TRTextMuted()) forState:UIControlStateNormal];
    NSUInteger idx = feed ? 0 : (friends ? 1 : 2);
    CGFloat tw = self.view.bounds.size.width / 3.0f;
    CGRect f = _underline.frame;
    f.origin.x = tw * idx;
    _underline.frame = f;
}

- (void)updateFilters {
    NSArray *keys = [NSArray arrayWithObjects:@"all", @"video", @"music", @"image", nil];
    for (NSUInteger i = 0; i < _filterButtons.count; i++) {
        UIButton *b = [_filterButtons objectAtIndex:i];
        BOOL active = [_currentFilter isEqualToString:[keys objectAtIndex:i]];
        [b setTitleColor:(active ? TRGreenDark() : TRTextMid()) forState:UIControlStateNormal];
    }
}

- (void)showGate:(NSString *)message mode:(NSString *)mode {
    _gateMode = mode ? mode : @"";
    [_gateButton setTitle:message forState:UIControlStateNormal];
    _gateButton.hidden = NO;
    _gateButton.userInteractionEnabled = (_gateMode.length > 0);
    [_content bringSubviewToFront:_gateButton];
}

- (void)hideGate {
    _gateMode = @"";
    _gateButton.hidden = YES;
}

- (void)render {
    [self updateTabs];
    [self updateFilters];
    _feedTable.hidden = YES;
    _accountTable.hidden = YES;
    _friendsScroll.hidden = YES;
    [self hideGate];
    _fab.hidden = ![_currentTab isEqualToString:@"feed"];
    TriloraStore *store = [TriloraStore shared];

    if ([_currentTab isEqualToString:@"feed"]) {
        if (!store.loaded && _offline) {
            _fab.hidden = YES;
            [self showGate:TR(@"Cannot reach the TRILORA server. Check your connection and the server URL in MENU -> Server settings.", @"Serverul TRILORA nu răspunde. Verifică conexiunea și adresa serverului din MENIU -> Setări server.") mode:@"server"];
            return;
        }
        _feedItems = [store filterMediaType:_currentFilter query:_searchQuery userId:nil];
        _feedTable.hidden = NO;
        [_feedTable reloadData];
        if (_feedItems.count == 0) {
            _feedTable.hidden = YES;
            if (_searchQuery.length > 0) [self showGate:TR(@"No clips match your search.", @"Niciun clip nu corespunde căutării.") mode:@""];
            else [self showGate:TR(@"No clips here yet.", @"Încă nu sunt clipuri aici.") mode:@""];
        }
    } else if ([_currentTab isEqualToString:@"friends"]) {
        if (!store.currentUser) {
            [self showGate:TR(@"Sign in to see your friends.", @"Intră în cont ca să vezi prietenii.") mode:@"auth"];
            return;
        }
        [self buildFriendsGrid];
        _friendsScroll.hidden = NO;
        if ([[store friendsOfCurrentUser] count] == 0) {
            _friendsScroll.hidden = YES;
            [self showGate:TR(@"No members yet.", @"Încă nu sunt membri.") mode:@""];
        }
    } else {
        if (!store.currentUser) {
            [self showGate:TR(@"Sign in to see your profile.", @"Intră în cont ca să vezi profilul tău.") mode:@"auth"];
            return;
        }
        NSString *uid = _profileUserId.length > 0 ? _profileUserId : store.currentUserId;
        if (![store findUser:uid]) uid = store.currentUserId;
        [self showAccount:uid];
    }
}

- (void)buildFriendsGrid {
    for (UIView *v in [_friendsScroll.subviews copy]) [v removeFromSuperview];
    TriloraStore *store = [TriloraStore shared];
    NSArray *friends = [store friendsOfCurrentUser];
    CGFloat w = _content.bounds.size.width;
    CGFloat cellW = w / 3.0f;
    CGFloat cellH = 112.0f;
    for (NSUInteger i = 0; i < friends.count; i++) {
        NSDictionary *u = [friends objectAtIndex:i];
        CGFloat x = cellW * (i % 3);
        CGFloat y = 10.0f + cellH * (i / 3);
        UIButton *cell = [UIButton buttonWithType:UIButtonTypeCustom];
        cell.frame = CGRectMake(x, y, cellW, cellH - 6.0f);
        cell.backgroundColor = [UIColor clearColor];
        cell.tag = (NSInteger)i;
        [cell addTarget:self action:@selector(friendTapped:) forControlEvents:UIControlEventTouchUpInside];

        NSString *name = TRStr(u, @"name");
        UILabel *avatar = TRLabel(@"", TRFont(22.0f, YES), [UIColor whiteColor]);
        avatar.frame = CGRectMake((cellW - 66.0f) / 2.0f, 6.0f, 66.0f, 66.0f);
        TRRoundAvatar(avatar, name, TRStr(u, @"color"));
        [cell addSubview:avatar];

        UILabel *nameLabel = TRLabel(name, TRFont(12.0f, YES), TRTextDark());
        nameLabel.textAlignment = UITextAlignmentCenter;
        nameLabel.frame = CGRectMake(4.0f, 76.0f, cellW - 8.0f, 16.0f);
        nameLabel.lineBreakMode = UILineBreakModeTailTruncation;
        nameLabel.numberOfLines = 1;
        [cell addSubview:nameLabel];

        UILabel *handle = TRLabel([@"@" stringByAppendingString:TRStr(u, @"username")], TRFont(10.0f, NO), TRTextMuted());
        handle.textAlignment = UITextAlignmentCenter;
        handle.frame = CGRectMake(4.0f, 91.0f, cellW - 8.0f, 14.0f);
        handle.lineBreakMode = UILineBreakModeTailTruncation;
        handle.numberOfLines = 1;
        [cell addSubview:handle];

        [_friendsScroll addSubview:cell];
    }
    NSUInteger rows = (friends.count + 2) / 3;
    _friendsScroll.contentSize = CGSizeMake(w, MAX(_content.bounds.size.height, rows * cellH + 16.0f));
}

- (void)showAccount:(NSString *)uid {
    TriloraStore *store = [TriloraStore shared];
    NSDictionary *u = [store findUser:uid];
    if (!u) {
        [self showGate:TR(@"Sign in to see your profile.", @"Intră în cont ca să vezi profilul tău.") mode:@"auth"];
        return;
    }
    _accountItems = [store filterMediaType:@"all" query:@"" userId:uid];
    CGFloat w = _content.bounds.size.width;
    UIView *header = [[UIView alloc] initWithFrame:CGRectMake(0.0f, 0.0f, w, 280.0f)];
    header.backgroundColor = TRFeedBG();

    UIView *cover = [[UIView alloc] initWithFrame:CGRectMake(0.0f, 0.0f, w, 220.0f)];
    cover.clipsToBounds = YES;
    CAGradientLayer *gradient = [CAGradientLayer layer];
    gradient.frame = cover.bounds;
    UIColor *stop1 = TRRGB(45, 77, 92);
    UIColor *stop2 = TRRGB(107, 74, 53);
    UIColor *stop3 = TRRGB(125, 44, 78);
    gradient.colors = [NSArray arrayWithObjects:(__bridge id)[stop1 CGColor], (__bridge id)[stop2 CGColor], (__bridge id)[stop3 CGColor], nil];
    [cover.layer addSublayer:gradient];
    [header addSubview:cover];

    NSString *name = TRStr(u, @"name");
    UILabel *avatar = TRLabel(@"", TRFont(36.0f, YES), [UIColor whiteColor]);
    avatar.frame = CGRectMake((w - 96.0f) / 2.0f, 24.0f, 96.0f, 96.0f);
    TRRoundAvatar(avatar, name, TRStr(u, @"color"));
    [cover addSubview:avatar];

    UILabel *nameLabel = TRLabel(name, TRFont(21.0f, YES), [UIColor whiteColor]);
    nameLabel.shadowColor = [UIColor colorWithWhite:0.0f alpha:0.5f];
    nameLabel.shadowOffset = CGSizeMake(1.0f, 1.0f);
    nameLabel.textAlignment = UITextAlignmentCenter;
    nameLabel.frame = CGRectMake(12.0f, 126.0f, w - 24.0f, 28.0f);
    [cover addSubview:nameLabel];

    NSInteger uploads = [store countUploads:uid];
    NSInteger followers = (NSInteger)[TRArr(u, @"followers") count];
    UILabel *uploadCount = TRLabel([NSString stringWithFormat:@"%ld", (long)uploads], TRFont(15.0f, YES), [UIColor whiteColor]);
    uploadCount.textAlignment = UITextAlignmentCenter;
    uploadCount.frame = CGRectMake(w / 2.0f - 100.0f, 162.0f, 80.0f, 20.0f);
    [cover addSubview:uploadCount];
    UILabel *uploadLabel = TRLabel(TR(@"UPLOADS", @"ÎNCĂRCĂRI"), TRFont(10.0f, NO), [UIColor colorWithWhite:1.0f alpha:0.9f]);
    uploadLabel.textAlignment = UITextAlignmentCenter;
    uploadLabel.frame = CGRectMake(w / 2.0f - 100.0f, 182.0f, 80.0f, 14.0f);
    [cover addSubview:uploadLabel];
    UILabel *followerCount = TRLabel([NSString stringWithFormat:@"%ld", (long)followers], TRFont(15.0f, YES), [UIColor whiteColor]);
    followerCount.textAlignment = UITextAlignmentCenter;
    followerCount.frame = CGRectMake(w / 2.0f + 20.0f, 162.0f, 80.0f, 20.0f);
    [cover addSubview:followerCount];
    UILabel *followerLabel = TRLabel(TR(@"FOLLOWERS", @"URMĂRITORI"), TRFont(10.0f, NO), [UIColor colorWithWhite:1.0f alpha:0.9f]);
    followerLabel.textAlignment = UITextAlignmentCenter;
    followerLabel.frame = CGRectMake(w / 2.0f + 20.0f, 182.0f, 80.0f, 14.0f);
    [cover addSubview:followerLabel];

    UIView *recent = [[UIView alloc] initWithFrame:CGRectMake(0.0f, 220.0f, w, 40.0f)];
    recent.backgroundColor = [UIColor whiteColor];
    UILabel *recentLabel = TRLabel(TR(@"Recent uploads", @"Încărcate recent"), TRFont(13.0f, YES), TRTextDark());
    recentLabel.frame = CGRectMake(12.0f, 10.0f, w - 120.0f, 20.0f);
    [recent addSubview:recentLabel];
    UILabel *handle = TRLabel([@"@" stringByAppendingString:TRStr(u, @"username")], TRFont(11.0f, NO), TRTextMuted());
    handle.textAlignment = UITextAlignmentRight;
    handle.frame = CGRectMake(w - 130.0f, 11.0f, 118.0f, 18.0f);
    [recent addSubview:handle];
    [header addSubview:recent];

    _accountTable.tableHeaderView = header;
    _accountTable.hidden = NO;
    [_accountTable reloadData];
}

#pragma mark - Table

- (NSInteger)tableView:(UITableView *)tableView numberOfRowsInSection:(NSInteger)section {
    return (NSInteger)((tableView == _feedTable ? _feedItems : _accountItems).count);
}

- (UITableViewCell *)tableView:(UITableView *)tableView cellForRowAtIndexPath:(NSIndexPath *)indexPath {
    static NSString *ident = @"TriloraFeedCell";
    TriloraFeedCell *cell = (TriloraFeedCell *)[tableView dequeueReusableCellWithIdentifier:ident];
    if (!cell) cell = [[TriloraFeedCell alloc] initWithStyle:UITableViewCellStyleDefault reuseIdentifier:ident];
    NSArray *items = (tableView == _feedTable) ? _feedItems : _accountItems;
    NSDictionary *media = [items objectAtIndex:(NSUInteger)indexPath.row];
    [cell configureWithMedia:media width:tableView.bounds.size.width];
    return cell;
}

- (CGFloat)tableView:(UITableView *)tableView heightForRowAtIndexPath:(NSIndexPath *)indexPath {
    return 252.0f;
}

- (void)tableView:(UITableView *)tableView didSelectRowAtIndexPath:(NSIndexPath *)indexPath {
    [tableView deselectRowAtIndexPath:indexPath animated:YES];
    NSArray *items = (tableView == _feedTable) ? _feedItems : _accountItems;
    if ((NSUInteger)indexPath.row >= items.count) return;
    NSDictionary *media = [items objectAtIndex:(NSUInteger)indexPath.row];
    TriloraMediaDetailViewController *detail = [[TriloraMediaDetailViewController alloc] initWithMediaId:TRStr(media, @"id")];
    [self.navigationController pushViewController:detail animated:YES];
}

#pragma mark - Actions

- (void)tabChosen:(UIButton *)sender {
    NSArray *keys = [NSArray arrayWithObjects:@"feed", @"friends", @"profile", nil];
    if (sender.tag < 0 || (NSUInteger)sender.tag >= keys.count) return;
    _currentTab = [keys objectAtIndex:(NSUInteger)sender.tag];
    if (sender.tag == 2) _profileUserId = @"";
    [self render];
}

- (void)filterChosen:(UIButton *)sender {
    NSArray *keys = [NSArray arrayWithObjects:@"all", @"video", @"music", @"image", nil];
    if (sender.tag < 0 || (NSUInteger)sender.tag >= keys.count) return;
    _currentFilter = [keys objectAtIndex:(NSUInteger)sender.tag];
    if (![_currentTab isEqualToString:@"feed"]) _currentTab = @"feed";
    [self render];
}

- (void)friendTapped:(UIButton *)sender {
    NSArray *friends = [[TriloraStore shared] friendsOfCurrentUser];
    if (sender.tag < 0 || (NSUInteger)sender.tag >= friends.count) return;
    NSDictionary *u = [friends objectAtIndex:(NSUInteger)sender.tag];
    _profileUserId = TRStr(u, @"id");
    _currentTab = @"profile";
    [self render];
}

- (void)gateTapped {
    if ([_gateMode isEqualToString:@"auth"]) [self openAuth];
    else if ([_gateMode isEqualToString:@"server"]) [self showServer];
}

- (void)openAuth {
    TriloraAuthViewController *auth = [[TriloraAuthViewController alloc] init];
    [self.navigationController pushViewController:auth animated:YES];
}

- (void)openInfo:(NSString *)page {
    TriloraInfoViewController *info = [[TriloraInfoViewController alloc] initWithPage:page];
    [self.navigationController pushViewController:info animated:YES];
}

- (void)uploadTapped {
    if (![TriloraStore shared].currentUser) {
        TRAlert(@"TRILORA", TR(@"Sign in to upload.", @"Intră în cont pentru a încărca."));
        [self openAuth];
        return;
    }
    [self.navigationController pushViewController:[[TriloraUploadViewController alloc] init] animated:YES];
}

- (void)showSearch {
    UIAlertView *a = [[UIAlertView alloc] initWithTitle:TR(@"Search TRILORA", @"Caută pe TRILORA")
                                                message:TR(@"Title, author or tag", @"Titlu, autor sau etichetă")
                                               delegate:self
                                      cancelButtonTitle:TR(@"Cancel", @"Anulează")
                                      otherButtonTitles:TR(@"Search", @"Caută"), nil];
    a.alertViewStyle = UIAlertViewStylePlainTextInput;
    a.tag = 1;
    UITextField *field = [a textFieldAtIndex:0];
    field.text = _searchQuery;
    field.autocapitalizationType = UITextAutocapitalizationTypeNone;
    [a show];
}

- (void)showServer {
    TRShowServerAlert(self);
}

- (void)serverChanged {
    TriloraStore *store = [TriloraStore shared];
    store.state = [NSDictionary dictionary];
    store.currentUser = nil;
    store.currentUserId = @"";
    store.loaded = NO;
    [TriloraImageLoader clearCache];
    _offline = NO;
    _searchQuery = @"";
    _profileUserId = @"";
    _currentTab = @"feed";
    _feedItems = [NSArray array];
    _accountItems = [NSArray array];
    [self hideGate];
    [self refreshData:NO];
}

- (void)menuTapped {
    BOOL logged = [TriloraStore shared].currentUser != nil;
    _menuTitles = [NSArray arrayWithObjects:
        TR(@"HOME", @"ACASĂ"),
        TR(@"Refresh", @"Reîncarcă"),
        TR(@"Search", @"Caută"),
        @"FAQ",
        TR(@"DOWNLOADS", @"DESCĂRCĂRI"),
        TR(@"RULES", @"REGULI"),
        (logged ? TR(@"My account", @"Contul meu") : TR(@"SIGN UP / LOG IN", @"ÎNREGISTRARE / INTRĂ ÎN CONT")),
        TR(@"Server settings", @"Setări server"),
        TR(@"Language: English / Română", @"Limbă: Română / English"),
        TR(@"Sign out", @"Ieși din cont"),
        nil];
    UIActionSheet *sheet = [[UIActionSheet alloc] initWithTitle:@"TRILORA" delegate:self cancelButtonTitle:nil destructiveButtonTitle:nil otherButtonTitles:nil];
    for (NSString *title in _menuTitles) [sheet addButtonWithTitle:title];
    [sheet setCancelButtonIndex:[sheet addButtonWithTitle:TR(@"Cancel", @"Anulează")]];
    [sheet showInView:self.view];
}

- (void)actionSheet:(UIActionSheet *)actionSheet clickedButtonAtIndex:(NSInteger)buttonIndex {
    if (buttonIndex < 0 || (NSUInteger)buttonIndex >= _menuTitles.count) return;
    BOOL logged = [TriloraStore shared].currentUser != nil;
    switch (buttonIndex) {
        case 0:
            _currentTab = @"feed";
            _currentFilter = @"all";
            _searchQuery = @"";
            _profileUserId = @"";
            [self render];
            [self refreshData:NO];
            break;
        case 1: [self refreshData:YES]; break;
        case 2: [self showSearch]; break;
        case 3: [self openInfo:@"faq"]; break;
        case 4: [self openInfo:@"downloads"]; break;
        case 5: [self openInfo:@"rules"]; break;
        case 6:
            if (logged) [self openInfo:@"account"];
            else [self openAuth];
            break;
        case 7: [self showServer]; break;
        case 8: {
            TRSetLang(TRIsRo() ? @"en" : @"ro");
            UINavigationController *nav = self.navigationController;
            [nav setViewControllers:[NSArray arrayWithObject:[[TriloraMainViewController alloc] init]] animated:NO];
            break;
        }
        case 9:
            if (!logged) TRAlert(@"TRILORA", TR(@"Sign in to use this action.", @"Intră în cont pentru această acțiune."));
            else [self logout];
            break;
        default: break;
    }
}

- (void)logout {
    NSString *token = TRToken();
    [[TriloraStore shared] clearSession];
    [TriloraImageLoader clearCache];
    _currentTab = @"feed";
    _currentFilter = @"all";
    _searchQuery = @"";
    _profileUserId = @"";
    [self render];
    TRAlert(@"TRILORA", TR(@"You are signed out.", @"Ai ieșit din cont."));
    if (token.length > 0) {
        [[TriloraApi shared] postWithToken:token path:@"/auth/logout" body:[NSDictionary dictionary] completion:^(id json, NSError *error) {
            [self refreshData:NO];
        }];
    } else {
        [self refreshData:NO];
    }
}

- (void)alertView:(UIAlertView *)alertView clickedButtonAtIndex:(NSInteger)buttonIndex {
    if (alertView.tag == 900) {
        if (buttonIndex == alertView.cancelButtonIndex) return;
        if (TRHandleServerAlert(alertView)) [self serverChanged];
        return;
    }
    if (alertView.tag == 1) {
        if (buttonIndex == alertView.cancelButtonIndex) return;
        UITextField *field = [alertView textFieldAtIndex:0];
        _searchQuery = [field.text stringByTrimmingCharactersInSet:[NSCharacterSet whitespaceAndNewlineCharacterSet]];
        _currentTab = @"feed";
        [self render];
    }
}

- (BOOL)shouldAutorotateToInterfaceOrientation:(UIInterfaceOrientation)orientation {
    return orientation == UIInterfaceOrientationPortrait;
}

@end
