#import "TriloraViewControllers.h"
#import "TriloraConfig.h"
#import "TriloraApi.h"

static NSString *TRDetailTypeName(NSString *type) {
    if ([@"video" isEqualToString:type]) return @"Video";
    if ([@"music" isEqualToString:type]) return TR(@"Music", @"Muzică");
    if ([@"image" isEqualToString:type]) return TR(@"Image", @"Imagine");
    return type ? type : @"";
}

static CGFloat TRTextHeight(NSString *text, UIFont *font, CGFloat width) {
    if (!text || text.length == 0) return 0.0f;
    CGSize size = [text sizeWithFont:font constrainedToSize:CGSizeMake(width, 2000.0f) lineBreakMode:UILineBreakModeWordWrap];
    return ceilf(size.height);
}

@implementation TriloraMediaDetailViewController {
    NSString *_mediaId;
    UIScrollView *_scroll;
    UIView *_stage;
    UIImageView *_stageImage;
    UIButton *_playButton;
    UIView *_timelineRow;
    UISlider *_slider;
    UILabel *_currentLabel;
    UILabel *_totalLabel;
    UILabel *_typeBadge;
    NSInteger _position;
    BOOL _playing;
    BOOL _actionRunning;
    NSTimer *_timer;
    UITextField *_commentField;
}

- (id)initWithMediaId:(NSString *)mediaId {
    self = [super initWithNibName:nil bundle:nil];
    if (self) _mediaId = [mediaId copy];
    return self;
}

- (void)viewDidLoad {
    [super viewDidLoad];
    CGFloat w = self.view.bounds.size.width;
    CGFloat h = self.view.bounds.size.height;
    self.view.backgroundColor = TRDarkBG();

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
    _typeBadge = TRLabel(@"", TRFont(10.0f, YES), [UIColor whiteColor]);
    _typeBadge.backgroundColor = TRPink();
    _typeBadge.textAlignment = UITextAlignmentCenter;
    _typeBadge.frame = CGRectMake(w - 82.0f, 11.0f, 72.0f, 22.0f);
    [bar addSubview:_typeBadge];

    _scroll = [[UIScrollView alloc] initWithFrame:CGRectMake(0.0f, 44.0f, w, h - 44.0f)];
    _scroll.backgroundColor = TRDarkBG();
    _scroll.alwaysBounceVertical = YES;
    [self.view addSubview:_scroll];

    _position = 0;
    _playing = NO;
    if ([[TriloraStore shared] findMedia:_mediaId]) [self rebuild];
    [self refreshBootstrap];
}

- (void)refreshBootstrap {
    [[TriloraApi shared] get:@"/bootstrap" completion:^(id json, NSError *error) {
        if (!error && [json isKindOfClass:[NSDictionary class]]) {
            [[TriloraStore shared] applyPayload:(NSDictionary *)json];
            if ([[TriloraStore shared] findMedia:_mediaId]) {
                [self rebuild];
                return;
            }
        }
        if (![[TriloraStore shared] findMedia:_mediaId]) {
            TRAlert(@"TRILORA", TR(@"This clip is no longer available.", @"Acest clip nu mai este disponibil."));
            [self.navigationController popViewControllerAnimated:YES];
        }
    }];
}

- (void)rebuild {
    if (_playing) {
        // Keep the simulated playback running while the page is refreshed.
        [_timer invalidate];
        _timer = [NSTimer scheduledTimerWithTimeInterval:1.0 target:self selector:@selector(tick) userInfo:nil repeats:YES];
    }
    for (UIView *v in [_scroll.subviews copy]) [v removeFromSuperview];
    TriloraStore *store = [TriloraStore shared];
    NSDictionary *m = [store findMedia:_mediaId];
    if (!m) return;
    CGFloat w = _scroll.bounds.size.width;
    BOOL isImage = [@"image" isEqualToString:TRStr(m, @"type")];

    _typeBadge.text = [[TRDetailTypeName(TRStr(m, @"type")) uppercaseString] copy];

    // Player stage
    _stage = [[UIView alloc] initWithFrame:CGRectMake(0.0f, 0.0f, w, 224.0f)];
    _stage.backgroundColor = [UIColor blackColor];
    _stage.clipsToBounds = YES;
    [_scroll addSubview:_stage];
    _stageImage = [[UIImageView alloc] initWithFrame:_stage.bounds];
    _stageImage.contentMode = UIViewContentModeScaleAspectFill;
    _stageImage.clipsToBounds = YES;
    _stageImage.backgroundColor = [UIColor blackColor];
    [_stage addSubview:_stageImage];
    NSString *thumb = TRStr(m, @"thumb");
    if (thumb.length == 0) thumb = @"/images/mixer.jpg";
    [TriloraImageLoader loadURL:thumb into:_stageImage];

    _playButton = nil;
    _timelineRow = nil;
    _slider = nil;
    _currentLabel = nil;
    _totalLabel = nil;
    if (!isImage) {
        _playButton = [UIButton buttonWithType:UIButtonTypeCustom];
        _playButton.frame = CGRectMake((w - 66.0f) / 2.0f, 79.0f, 66.0f, 66.0f);
        _playButton.backgroundColor = [UIColor colorWithWhite:0.0f alpha:0.55f];
        _playButton.layer.cornerRadius = 33.0f;
        _playButton.layer.borderWidth = 2.0f;
        _playButton.layer.borderColor = [[UIColor colorWithWhite:1.0f alpha:0.9f] CGColor];
        [_playButton setTitleColor:[UIColor whiteColor] forState:UIControlStateNormal];
        _playButton.titleLabel.font = TRFont(24.0f, YES);
        [_playButton addTarget:self action:@selector(togglePlay) forControlEvents:UIControlEventTouchUpInside];
        [_stage addSubview:_playButton];

        _timelineRow = [[UIView alloc] initWithFrame:CGRectMake(0.0f, 224.0f, w, 32.0f)];
        _timelineRow.backgroundColor = TRRGB(22, 22, 22);
        [_scroll addSubview:_timelineRow];
        _currentLabel = TRLabel(@"0:00", TRFont(11.0f, NO), [UIColor whiteColor]);
        _currentLabel.frame = CGRectMake(10.0f, 7.0f, 44.0f, 18.0f);
        [_timelineRow addSubview:_currentLabel];
        _slider = [[UISlider alloc] initWithFrame:CGRectMake(52.0f, 0.0f, w - 106.0f, 32.0f)];
        _slider.minimumValue = 0.0f;
        _slider.maximumValue = 1.0f;
        _slider.continuous = YES;
        [_slider addTarget:self action:@selector(sliderChanged) forControlEvents:UIControlEventValueChanged];
        [_timelineRow addSubview:_slider];
        _totalLabel = TRLabel(@"0:00", TRFont(11.0f, NO), [UIColor whiteColor]);
        _totalLabel.textAlignment = UITextAlignmentRight;
        _totalLabel.frame = CGRectMake(w - 54.0f, 7.0f, 44.0f, 18.0f);
        [_timelineRow addSubview:_totalLabel];
    }

    CGFloat y = isImage ? 224.0f : 256.0f;
    UIFont *titleFont = TRFont(17.0f, YES);
    UIFont *bodyFont = TRFont(12.0f, NO);

    NSString *title = TRString([m objectForKey:@"title"]);
    CGFloat titleH = MAX(24.0f, TRTextHeight(title, titleFont, w - 24.0f));
    UILabel *titleLabel = TRLabel(title, titleFont, [UIColor whiteColor]);
    titleLabel.frame = CGRectMake(12.0f, y + 10.0f, w - 24.0f, titleH);
    [_scroll addSubview:titleLabel];
    y += 10.0f + titleH + 8.0f;

    // Like + views
    NSInteger likeCount = (NSInteger)[TRArr(m, @"likes") count];
    BOOL liked = [store isLiked:m];
    UIButton *likeButton = TRButton([NSString stringWithFormat:@"♥ %@  %ld", TR(liked ? @"Liked" : @"Like", liked ? @"Apreciat" : @"Apreciază"), (long)likeCount], TRDarkPanel(), (liked ? TRRGB(255, 90, 168) : TRRGB(255, 157, 204)), 12.0f);
    likeButton.layer.borderColor = [TRRGB(51, 51, 51) CGColor];
    likeButton.frame = CGRectMake(12.0f, y, 168.0f, 32.0f);
    [likeButton addTarget:self action:@selector(likeTapped) forControlEvents:UIControlEventTouchUpInside];
    [_scroll addSubview:likeButton];
    NSInteger views = TRInt(m, @"views");
    UILabel *viewsLabel = TRLabel([NSString stringWithFormat:@"%@ %@", TRNum(views), TR(@"views", @"vizualizări")], bodyFont, TRRGB(189, 189, 189));
    viewsLabel.textAlignment = UITextAlignmentRight;
    viewsLabel.lineBreakMode = UILineBreakModeTailTruncation;
    viewsLabel.frame = CGRectMake(w - 190.0f, y + 7.0f, 178.0f, 18.0f);
    [_scroll addSubview:viewsLabel];
    y += 42.0f;

    // Uploader row
    NSDictionary *owner = [store findUser:TRStr(m, @"userId")];
    NSString *ownerName = owner ? TRStr(owner, @"name") : @"TRILORA";
    UILabel *avatar = TRLabel(@"", TRFont(15.0f, YES), [UIColor whiteColor]);
    avatar.frame = CGRectMake(12.0f, y, 40.0f, 40.0f);
    TRRoundAvatar(avatar, ownerName, owner ? TRStr(owner, @"color") : @"#54758a");
    [_scroll addSubview:avatar];
    UILabel *uploaderName = TRLabel(ownerName, TRFont(13.0f, YES), [UIColor whiteColor]);
    uploaderName.frame = CGRectMake(60.0f, y, w - 60.0f - 118.0f, 18.0f);
    uploaderName.lineBreakMode = UILineBreakModeTailTruncation;
    uploaderName.numberOfLines = 1;
    [_scroll addSubview:uploaderName];
    NSString *location = owner ? TRStr(owner, @"location") : @"";
    if (owner && TRBool(owner, @"vip")) location = location.length > 0 ? [location stringByAppendingString:@" · VIP"] : @"VIP";
    UILabel *uploaderMeta = TRLabel(location.length > 0 ? location : [@"@" stringByAppendingString:(owner ? TRStr(owner, @"username") : @"trilora")], TRFont(11.0f, NO), TRRGB(158, 158, 158));
    uploaderMeta.frame = CGRectMake(60.0f, y + 20.0f, w - 60.0f - 118.0f, 16.0f);
    uploaderMeta.lineBreakMode = UILineBreakModeTailTruncation;
    uploaderMeta.numberOfLines = 1;
    [_scroll addSubview:uploaderMeta];
    if (owner) {
        BOOL own = store.currentUser != nil && [store.currentUserId isEqualToString:TRStr(owner, @"id")];
        if (!own) {
            BOOL following = [store isFollowing:TRStr(owner, @"id")];
            UIButton *follow = TROutlineButton(TR(following ? @"Following" : @"Follow", following ? @"Urmărești" : @"Urmărește"), [UIColor whiteColor], [UIColor colorWithWhite:0.8f alpha:1.0f], self, @selector(followTapped));
            follow.frame = CGRectMake(w - 108.0f, y + 5.0f, 96.0f, 30.0f);
            [_scroll addSubview:follow];
        }
    }
    y += 50.0f;

    NSString *description = TRString([m objectForKey:@"description"]);
    if (description.length > 0) {
        CGFloat descH = TRTextHeight(description, bodyFont, w - 24.0f);
        UILabel *descLabel = TRLabel(description, bodyFont, TRRGB(201, 201, 201));
        descLabel.frame = CGRectMake(12.0f, y, w - 24.0f, descH);
        [_scroll addSubview:descLabel];
        y += descH + 8.0f;
    }
    NSMutableString *tagsText = [NSMutableString string];
    for (id tag in TRArr(m, @"tags")) {
        NSString *t = TRString(tag);
        if (t.length == 0) continue;
        if (tagsText.length > 0) [tagsText appendString:@"   "];
        [tagsText appendFormat:@"#%@", t];
    }
    if (tagsText.length > 0) {
        CGFloat tagsH = TRTextHeight(tagsText, bodyFont, w - 24.0f);
        UILabel *tagsLabel = TRLabel(tagsText, bodyFont, TRRGB(239, 90, 166));
        tagsLabel.frame = CGRectMake(12.0f, y, w - 24.0f, tagsH);
        [_scroll addSubview:tagsLabel];
        y += tagsH + 8.0f;
    }

    // Comments
    y += 10.0f;
    UILabel *commentsTitle = TRLabel(TR(@"Comments", @"Comentarii"), TRFont(13.0f, YES), [UIColor whiteColor]);
    commentsTitle.frame = CGRectMake(12.0f, y, w - 24.0f, 20.0f);
    [_scroll addSubview:commentsTitle];
    y += 24.0f;
    NSArray *comments = [store commentsForMedia:_mediaId];
    if (comments.count == 0) {
        UILabel *empty = TRLabel(TR(@"No comments yet.", @"Încă nu sunt comentarii."), bodyFont, TRRGB(154, 154, 154));
        empty.frame = CGRectMake(12.0f, y, w - 24.0f, 18.0f);
        [_scroll addSubview:empty];
        y += 22.0f;
    } else {
        for (id item in comments) {
            if (![item isKindOfClass:[NSDictionary class]]) continue;
            NSDictionary *cm = (NSDictionary *)item;
            NSDictionary *author = [store findUser:TRStr(cm, @"userId")];
            UILabel *who = TRLabel(author ? TRStr(author, @"name") : @"TRILORA", TRFont(11.0f, YES), TRRGB(255, 127, 189));
            who.frame = CGRectMake(12.0f, y, w - 24.0f, 16.0f);
            [_scroll addSubview:who];
            y += 16.0f;
            NSString *text = TRString([cm objectForKey:@"text"]);
            CGFloat ch = MAX(18.0f, TRTextHeight(text, bodyFont, w - 24.0f));
            UILabel *what = TRLabel(text, bodyFont, TRRGB(221, 221, 221));
            what.frame = CGRectMake(12.0f, y, w - 24.0f, ch);
            [_scroll addSubview:what];
            y += ch + 8.0f;
        }
    }

    _commentField = nil;
    if (store.currentUser) {
        _commentField = [[UITextField alloc] initWithFrame:CGRectMake(12.0f, y + 2.0f, w - 24.0f - 80.0f, 38.0f)];
        _commentField.borderStyle = UITextBorderStyleRoundedRect;
        _commentField.font = TRFont(13.0f, NO);
        _commentField.textColor = [UIColor whiteColor];
        _commentField.backgroundColor = TRRGB(36, 36, 36);
        _commentField.placeholder = TR(@"Write a comment…", @"Scrie un comentariu…");
        _commentField.autocorrectionType = UITextAutocorrectionTypeNo;
        _commentField.returnKeyType = UIReturnKeyDone;
        [_scroll addSubview:_commentField];
        UIButton *post = TRButton(TR(@"Post", @"Trimite"), TRPink(), [UIColor whiteColor], 12.0f);
        post.frame = CGRectMake(w - 12.0f - 74.0f, y + 2.0f, 74.0f, 38.0f);
        [post addTarget:self action:@selector(postComment) forControlEvents:UIControlEventTouchUpInside];
        [_scroll addSubview:post];
        y += 50.0f;
    } else {
        UIButton *gate = TRButton(TR(@"Sign in to comment.", @"Intră în cont pentru a comenta."), [UIColor clearColor], TRRGB(169, 213, 61), 12.0f);
        gate.layer.borderWidth = 0.0f;
        gate.frame = CGRectMake(12.0f, y, w - 24.0f, 36.0f);
        [gate addTarget:self action:@selector(openAuth) forControlEvents:UIControlEventTouchUpInside];
        [_scroll addSubview:gate];
        y += 42.0f;
    }

    // Similar clips
    y += 12.0f;
    UILabel *similarTitle = TRLabel(TR(@"SIMILAR", @"SIMILARE"), TRFont(13.0f, YES), [UIColor whiteColor]);
    similarTitle.frame = CGRectMake(12.0f, y, w - 24.0f, 20.0f);
    [_scroll addSubview:similarTitle];
    y += 26.0f;
    NSArray *similar = [store similarMedia:m limit:6];
    for (NSUInteger i = 0; i < similar.count; i++) {
        NSDictionary *s = [similar objectAtIndex:i];
        UIButton *row = [UIButton buttonWithType:UIButtonTypeCustom];
        row.frame = CGRectMake(0.0f, y, w, 72.0f);
        row.backgroundColor = [UIColor clearColor];
        row.tag = (NSInteger)i;
        [row addTarget:self action:@selector(similarTapped:) forControlEvents:UIControlEventTouchUpInside];
        UIImageView *thumbView = [[UIImageView alloc] initWithFrame:CGRectMake(12.0f, 6.0f, 96.0f, 60.0f)];
        thumbView.backgroundColor = TRRGB(42, 42, 42);
        thumbView.contentMode = UIViewContentModeScaleAspectFill;
        thumbView.clipsToBounds = YES;
        NSString *st = TRStr(s, @"thumb");
        if (st.length == 0) st = @"/images/mixer.jpg";
        [TriloraImageLoader loadURL:st into:thumbView];
        [row addSubview:thumbView];
        UILabel *sTitle = TRLabel(TRString([s objectForKey:@"title"]), TRFont(12.0f, YES), TRRGB(242, 242, 242));
        sTitle.numberOfLines = 2;
        sTitle.lineBreakMode = UILineBreakModeTailTruncation;
        sTitle.frame = CGRectMake(118.0f, 6.0f, w - 130.0f, 32.0f);
        [row addSubview:sTitle];
        NSDictionary *sOwner = [store findUser:TRStr(s, @"userId")];
        NSString *viewsPart = [NSString stringWithFormat:@"%@ %@", TRNum(TRInt(s, @"views")), TR(@"views", @"vizualizări")];
        UILabel *sMeta = TRLabel([NSString stringWithFormat:@"%@ · %@", sOwner ? TRStr(sOwner, @"name") : @"TRILORA", viewsPart], TRFont(10.0f, NO), TRDarkMuted());
        sMeta.frame = CGRectMake(118.0f, 42.0f, w - 130.0f, 16.0f);
        sMeta.lineBreakMode = UILineBreakModeTailTruncation;
        sMeta.numberOfLines = 1;
        [row addSubview:sMeta];
        NSInteger sd = TRInt(s, @"duration");
        if (sd > 0) {
            UILabel *dur = TRLabel(TRClock(sd), TRFont(10.0f, NO), [UIColor whiteColor]);
            dur.backgroundColor = [UIColor colorWithWhite:0.0f alpha:0.65f];
            dur.textAlignment = UITextAlignmentCenter;
            dur.frame = CGRectMake(12.0f + 96.0f - 40.0f, 6.0f + 60.0f - 16.0f, 40.0f, 14.0f);
            [row addSubview:dur];
        }
        [_scroll addSubview:row];
        y += 72.0f;
    }

    _scroll.contentSize = CGSizeMake(w, y + 24.0f);
    [self updateTimeline];
}

#pragma mark - Playback

- (void)updateTimeline {
    NSDictionary *m = [[TriloraStore shared] findMedia:_mediaId];
    NSInteger d = m ? TRInt(m, @"duration") : 0;
    if (_currentLabel) _currentLabel.text = TRClock(_position);
    if (_totalLabel) _totalLabel.text = TRClock(d);
    if (_slider) _slider.value = d > 0 ? (float)_position / (float)d : 0.0f;
    if (_playButton) [_playButton setTitle:(_playing ? @"II" : @"▶") forState:UIControlStateNormal];
}

- (void)togglePlay {
    NSDictionary *m = [[TriloraStore shared] findMedia:_mediaId];
    NSInteger d = m ? TRInt(m, @"duration") : 0;
    if (d <= 0) return;
    if (_playing) {
        _playing = NO;
        [_timer invalidate];
        _timer = nil;
    } else {
        if (_position >= d) _position = 0;
        _playing = YES;
        _timer = [NSTimer scheduledTimerWithTimeInterval:1.0 target:self selector:@selector(tick) userInfo:nil repeats:YES];
    }
    [self updateTimeline];
}

- (void)tick {
    NSDictionary *m = [[TriloraStore shared] findMedia:_mediaId];
    NSInteger d = m ? TRInt(m, @"duration") : 0;
    _position += 1;
    if (_position >= d) {
        _position = d;
        _playing = NO;
        [_timer invalidate];
        _timer = nil;
    }
    [self updateTimeline];
}

- (void)sliderChanged {
    NSDictionary *m = [[TriloraStore shared] findMedia:_mediaId];
    NSInteger d = m ? TRInt(m, @"duration") : 0;
    if (d > 0) _position = (NSInteger)(_slider.value * (float)d);
    [self updateTimeline];
}

#pragma mark - Actions

- (void)openAuth {
    [self.navigationController pushViewController:[[TriloraAuthViewController alloc] init] animated:YES];
}

- (void)likeTapped {
    if (_actionRunning) return;
    if (![TriloraStore shared].currentUser) {
        TRAlert(@"TRILORA", TR(@"Sign in to continue.", @"Intră în cont pentru a continua."));
        [self openAuth];
        return;
    }
    _actionRunning = YES;
    NSString *path = [NSString stringWithFormat:@"/media/%@/like", _mediaId];
    [[TriloraApi shared] post:path body:[NSDictionary dictionary] completion:^(id json, NSError *error) {
        _actionRunning = NO;
        if (!error && [json isKindOfClass:[NSDictionary class]]) {
            [[TriloraStore shared] applyPayload:(NSDictionary *)json];
            [self rebuild];
        } else {
            TRAlert(@"TRILORA", TR(@"Could not update the like. Try again.", @"Nu am putut actualiza aprecierea. Încearcă din nou."));
        }
    }];
}

- (void)followTapped {
    if (_actionRunning) return;
    TriloraStore *store = [TriloraStore shared];
    if (!store.currentUser) {
        TRAlert(@"TRILORA", TR(@"Sign in to continue.", @"Intră în cont pentru a continua."));
        [self openAuth];
        return;
    }
    NSDictionary *m = [store findMedia:_mediaId];
    NSDictionary *owner = m ? [store findUser:TRStr(m, @"userId")] : nil;
    NSString *username = owner ? TRStr(owner, @"username") : @"";
    if (username.length == 0) return;
    _actionRunning = YES;
    NSString *encoded = [username stringByAddingPercentEscapesUsingEncoding:NSUTF8StringEncoding];
    NSString *path = [NSString stringWithFormat:@"/users/%@/follow", encoded];
    [[TriloraApi shared] post:path body:[NSDictionary dictionary] completion:^(id json, NSError *error) {
        _actionRunning = NO;
        if (!error && [json isKindOfClass:[NSDictionary class]]) {
            [[TriloraStore shared] applyPayload:(NSDictionary *)json];
            [self rebuild];
        } else {
            TRAlert(@"TRILORA", TR(@"Could not update follow. Try again.", @"Nu am putut actualiza urmărirea. Încearcă din nou."));
        }
    }];
}

- (void)postComment {
    if (_actionRunning || !_commentField) return;
    NSString *text = [_commentField.text stringByTrimmingCharactersInSet:[NSCharacterSet whitespaceAndNewlineCharacterSet]];
    if (text.length == 0) {
        TRAlert(@"TRILORA", TR(@"Write a comment first.", @"Scrie mai întâi un comentariu."));
        return;
    }
    if (![TriloraStore shared].currentUser) {
        TRAlert(@"TRILORA", TR(@"Sign in to comment.", @"Intră în cont pentru a comenta."));
        [self openAuth];
        return;
    }
    _actionRunning = YES;
    NSString *path = [NSString stringWithFormat:@"/media/%@/comments", _mediaId];
    NSDictionary *body = [NSDictionary dictionaryWithObject:text forKey:@"text"];
    [[TriloraApi shared] post:path body:body completion:^(id json, NSError *error) {
        _actionRunning = NO;
        if (!error && [json isKindOfClass:[NSDictionary class]]) {
            [[TriloraStore shared] applyPayload:(NSDictionary *)json];
            [self rebuild];
        } else {
            TRAlert(@"TRILORA", TR(@"Could not update. Try again.", @"Nu am putut actualiza. Încearcă din nou."));
        }
    }];
}

- (void)similarTapped:(UIButton *)sender {
    NSDictionary *m = [[TriloraStore shared] findMedia:_mediaId];
    if (!m) return;
    NSArray *similar = [[TriloraStore shared] similarMedia:m limit:6];
    if (sender.tag < 0 || (NSUInteger)sender.tag >= similar.count) return;
    [_timer invalidate];
    _timer = nil;
    _playing = NO;
    _position = 0;
    NSDictionary *next = [similar objectAtIndex:(NSUInteger)sender.tag];
    _mediaId = [TRStr(next, @"id") copy];
    [_scroll setContentOffset:CGPointZero animated:NO];
    [self rebuild];
}

- (void)goBack {
    [self.navigationController popViewControllerAnimated:YES];
}

- (void)viewWillDisappear:(BOOL)animated {
    [super viewWillDisappear:animated];
    [_timer invalidate];
    _timer = nil;
    _playing = NO;
}

- (BOOL)shouldAutorotateToInterfaceOrientation:(UIInterfaceOrientation)orientation {
    return orientation == UIInterfaceOrientationPortrait;
}

@end
