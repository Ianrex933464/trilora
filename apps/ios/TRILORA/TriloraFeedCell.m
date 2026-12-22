#import "TriloraViewControllers.h"
#import "TriloraConfig.h"
#import "TriloraApi.h"

static NSString *TRTypeName(NSString *type) {
    if ([@"video" isEqualToString:type]) return @"Video";
    if ([@"music" isEqualToString:type]) return TR(@"Music", @"Muzică");
    if ([@"image" isEqualToString:type]) return TR(@"Image", @"Imagine");
    return type ? type : @"";
}

@implementation TriloraFeedCell {
    UIView *_card;
    UILabel *_avatar;
    UILabel *_author;
    UILabel *_caption;
    UILabel *_type;
    UIImageView *_cover;
    UIView *_overlay;
    UILabel *_comments;
    UILabel *_views;
}

- (id)initWithStyle:(UITableViewCellStyle)style reuseIdentifier:(NSString *)reuseIdentifier {
    self = [super initWithStyle:style reuseIdentifier:reuseIdentifier];
    if (self) {
        self.backgroundColor = TRFeedBG();
        self.contentView.backgroundColor = TRFeedBG();
        self.selectionStyle = UITableViewCellSelectionStyleNone;

        _card = [[UIView alloc] initWithFrame:CGRectZero];
        _card.backgroundColor = [UIColor whiteColor];
        _card.layer.borderWidth = 1.0f;
        _card.layer.borderColor = [TRRGB(207, 207, 207) CGColor];
        _card.layer.cornerRadius = 2.0f;
        _card.clipsToBounds = YES;
        [self.contentView addSubview:_card];

        _avatar = TRLabel(@"", TRFont(14.0f, YES), [UIColor whiteColor]);
        [_card addSubview:_avatar];
        _author = TRLabel(@"", TRFont(13.0f, YES), TRTextDark());
        _author.lineBreakMode = UILineBreakModeTailTruncation;
        _author.numberOfLines = 1;
        [_card addSubview:_author];
        _caption = TRLabel(@"", TRFont(12.0f, NO), TRTextMid());
        _caption.numberOfLines = 2;
        _caption.lineBreakMode = UILineBreakModeTailTruncation;
        [_card addSubview:_caption];
        _type = TRLabel(@"", TRFont(9.0f, YES), TRGreenDark());
        _type.backgroundColor = TRRGB(238, 244, 220);
        _type.textAlignment = UITextAlignmentCenter;
        _type.numberOfLines = 1;
        [_card addSubview:_type];

        _cover = [[UIImageView alloc] initWithFrame:CGRectZero];
        _cover.backgroundColor = TRRGB(34, 34, 34);
        _cover.contentMode = UIViewContentModeScaleAspectFill;
        _cover.clipsToBounds = YES;
        [_card addSubview:_cover];

        _overlay = [[UIView alloc] initWithFrame:CGRectZero];
        _overlay.backgroundColor = [UIColor colorWithWhite:0.0f alpha:0.55f];
        [_card addSubview:_overlay];
        _comments = TRLabel(@"", TRFont(11.0f, NO), [UIColor whiteColor]);
        _comments.numberOfLines = 1;
        [_overlay addSubview:_comments];
        _views = TRLabel(@"", TRFont(11.0f, NO), [UIColor colorWithWhite:1.0f alpha:0.9f]);
        _views.textAlignment = UITextAlignmentRight;
        _views.numberOfLines = 1;
        [_overlay addSubview:_views];
    }
    return self;
}

- (void)configureWithMedia:(NSDictionary *)media width:(CGFloat)width {
    CGFloat w = width > 0.0f ? width : 320.0f;
    CGFloat pad = 7.0f;
    CGFloat cardW = w - pad * 2.0f;
    _card.frame = CGRectMake(pad, 5.0f, cardW, 242.0f);

    _avatar.frame = CGRectMake(8.0f, 8.0f, 36.0f, 36.0f);
    _avatar.font = TRFont(14.0f, YES);
    _author.frame = CGRectMake(52.0f, 7.0f, cardW - 52.0f - 70.0f, 18.0f);
    _caption.frame = CGRectMake(52.0f, 24.0f, cardW - 52.0f - 12.0f, 30.0f);
    _type.frame = CGRectMake(cardW - 64.0f, 9.0f, 56.0f, 16.0f);
    _cover.frame = CGRectMake(0.0f, 52.0f, cardW, 190.0f);
    _overlay.frame = CGRectMake(0.0f, 218.0f, cardW, 24.0f);
    _comments.frame = CGRectMake(8.0f, 3.0f, cardW - 90.0f, 18.0f);
    _views.frame = CGRectMake(cardW - 118.0f, 3.0f, 110.0f, 18.0f);

    TriloraStore *store = [TriloraStore shared];
    NSDictionary *owner = [store findUser:TRStr(media, @"userId")];
    NSString *author = owner ? TRStr(owner, @"name") : @"TRILORA";
    NSString *color = owner ? TRStr(owner, @"color") : @"#54758a";
    _avatar.font = TRFont(14.0f, YES);
    TRRoundAvatar(_avatar, author, color);
    _author.text = author;
    _caption.text = TRString([media objectForKey:@"title"]);
    _type.text = [[TRTypeName(TRStr(media, @"type")) uppercaseString] stringByAppendingString:@" "];
    _type.text = [TRTypeName(TRStr(media, @"type")) uppercaseString];
    NSString *thumb = TRStr(media, @"thumb");
    if (thumb.length == 0) thumb = @"/images/mixer.jpg";
    [TriloraImageLoader loadURL:thumb into:_cover];

    NSInteger n = (NSInteger)[[store commentsForMedia:TRStr(media, @"id")] count];
    if (TRIsRo()) _comments.text = (n == 1) ? @"1 comentariu" : [NSString stringWithFormat:@"%ld comentarii", (long)n];
    else _comments.text = (n == 1) ? @"1 comment" : [NSString stringWithFormat:@"%ld comments", (long)n];
    NSInteger views = TRInt(media, @"views");
    NSString *viewLabel = TRIsRo() ? (views == 1 ? @"vizualizare" : @"vizualizări") : (views == 1 ? @"view" : @"views");
    _views.text = [NSString stringWithFormat:@"%@ %@", TRNum(views), viewLabel];
}

@end
