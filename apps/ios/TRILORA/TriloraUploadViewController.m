#import "TriloraViewControllers.h"
#import "TriloraConfig.h"
#import "TriloraApi.h"

// Pure C base64 encoder so the app does not need iOS 7's NSData base64 methods.
static NSString *TRBase64Encode(NSData *data) {
    static const char table[] = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    const unsigned char *bytes = (const unsigned char *)[data bytes];
    NSUInteger len = [data length];
    NSMutableData *out = [NSMutableData dataWithCapacity:((len + 2) / 3) * 4];
    for (NSUInteger i = 0; i < len; i += 3) {
        unsigned int value = (unsigned int)bytes[i] << 16;
        if (i + 1 < len) value |= (unsigned int)bytes[i + 1] << 8;
        if (i + 2 < len) value |= (unsigned int)bytes[i + 2];
        char c[4];
        c[0] = table[(value >> 18) & 0x3f];
        c[1] = table[(value >> 12) & 0x3f];
        c[2] = (i + 1 < len) ? table[(value >> 6) & 0x3f] : '=';
        c[3] = (i + 2 < len) ? table[value & 0x3f] : '=';
        [out appendBytes:c length:4];
    }
    return [[NSString alloc] initWithData:out encoding:NSASCIIStringEncoding];
}

static UIImage *TRResizeImage(UIImage *image, CGFloat maxSide) {
    if (!image) return nil;
    CGSize size = image.size;
    CGFloat maxNow = MAX(size.width, size.height);
    if (maxNow <= maxSide) return image;
    CGFloat scale = maxSide / maxNow;
    CGSize target = CGSizeMake(floorf(size.width * scale), floorf(size.height * scale));
    UIGraphicsBeginImageContext(target);
    [image drawInRect:CGRectMake(0.0f, 0.0f, target.width, target.height)];
    UIImage *small = UIGraphicsGetImageFromCurrentImageContext();
    UIGraphicsEndImageContext();
    return small ? small : image;
}

@implementation TriloraUploadViewController {
    UIScrollView *_scroll;
    UIView *_formBox;
    UIImageView *_preview;
    UILabel *_selectedLabel;
    UITextField *_titleField;
    UITextField *_descField;
    UISegmentedControl *_categoryControl;
    UIButton *_publishBtn;
    UILabel *_errorLabel;
    UIImage *_pickedImage;
    NSData *_pickedData;
    NSArray *_categories;
    BOOL _busy;
}

- (void)viewDidLoad {
    [super viewDidLoad];
    if (TRToken().length == 0) {
        TRAlert(@"TRILORA", TR(@"Sign in to upload.", @"Intră în cont pentru a încărca."));
    }
    self.view.backgroundColor = TRFeedBG();
    _categories = [NSArray arrayWithObjects:@"nature", @"autumn", @"city", @"food", nil];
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
    UILabel *tag = TRLabel(TR(@"Upload to TRILORA", @"Încarcă pe TRILORA"), TRFont(11.0f, YES), TRRGB(244, 255, 224));
    tag.textAlignment = UITextAlignmentRight;
    tag.frame = CGRectMake(w - 160.0f, 13.0f, 150.0f, 18.0f);
    [bar addSubview:tag];

    _scroll = [[UIScrollView alloc] initWithFrame:CGRectMake(0.0f, 44.0f, w, h - 44.0f)];
    _scroll.backgroundColor = TRFeedBG();
    [self.view addSubview:_scroll];

    UILabel *intro = TRLabel(TR(@"Post videos, music or images from:", @"Postează clipuri video, muzică sau imagini din:"), TRFont(14.0f, YES), TRTextDark());
    intro.textAlignment = UITextAlignmentCenter;
    intro.frame = CGRectMake(12.0f, 12.0f, w - 24.0f, 22.0f);
    [_scroll addSubview:intro];
    UILabel *limit = TRLabel(TR(@"Maximum photo size: 6 MB. Files are stored on your TRILORA server.", @"Mărime maximă pentru fotografie: 6 MB. Fișierele sunt salvate pe serverul tău TRILORA."), TRFont(11.0f, NO), TRTextMuted());
    limit.textAlignment = UITextAlignmentCenter;
    limit.frame = CGRectMake(12.0f, 36.0f, w - 24.0f, 30.0f);
    [_scroll addSubview:limit];

    NSArray *chooserTitles = [NSArray arrayWithObjects:TR(@"Gallery", @"Galerie"), TR(@"Camera", @"Cameră"), TR(@"Audio", @"Audio"), @"Video", nil];
    NSArray *chooserActions = [NSArray arrayWithObjects:@"pickGallery", @"pickCamera", @"pickAudio", @"pickVideo", nil];
    CGFloat cw = (w - 24.0f - 18.0f) / 4.0f;
    for (NSUInteger i = 0; i < chooserTitles.count; i++) {
        UIButton *b = TRButton([chooserTitles objectAtIndex:i], TRRGB(250, 250, 250), TRTextDark(), 11.0f);
        b.layer.borderColor = [TRRGB(208, 208, 208) CGColor];
        b.frame = CGRectMake(12.0f + (cw + 6.0f) * i, 76.0f, cw, 68.0f);
        [b addTarget:self action:NSSelectorFromString([chooserActions objectAtIndex:i]) forControlEvents:UIControlEventTouchUpInside];
        [_scroll addSubview:b];
    }
    UILabel *hint = TRLabel(TR(@"Choose a photo, audio or video file first.", @"Alege mai întâi o fotografie, un fișier audio sau video."), TRFont(12.0f, NO), TRTextMuted());
    hint.textAlignment = UITextAlignmentCenter;
    hint.frame = CGRectMake(12.0f, 154.0f, w - 24.0f, 18.0f);
    [_scroll addSubview:hint];

    _formBox = [[UIView alloc] initWithFrame:CGRectMake(12.0f, 180.0f, w - 24.0f, 472.0f)];
    _formBox.backgroundColor = [UIColor whiteColor];
    _formBox.layer.borderWidth = 1.0f;
    _formBox.layer.borderColor = [TRRGB(208, 208, 208) CGColor];
    _formBox.layer.cornerRadius = 2.0f;
    _formBox.hidden = YES;
    [_scroll addSubview:_formBox];
    CGFloat iw = _formBox.bounds.size.width - 24.0f;
    _preview = [[UIImageView alloc] initWithFrame:CGRectMake(12.0f, 12.0f, iw, 170.0f)];
    _preview.backgroundColor = TRRGB(34, 34, 34);
    _preview.contentMode = UIViewContentModeScaleAspectFit;
    _preview.clipsToBounds = YES;
    [_formBox addSubview:_preview];
    _selectedLabel = TRLabel(@"", TRFont(11.0f, NO), TRTextMid());
    _selectedLabel.numberOfLines = 2;
    _selectedLabel.frame = CGRectMake(12.0f, 188.0f, iw, 30.0f);
    [_formBox addSubview:_selectedLabel];
    _titleField = [[UITextField alloc] initWithFrame:CGRectMake(12.0f, 226.0f, iw, 38.0f)];
    _titleField.borderStyle = UITextBorderStyleRoundedRect;
    _titleField.placeholder = TR(@"Title", @"Titlu");
    _titleField.font = TRFont(14.0f, NO);
    _titleField.autocorrectionType = UITextAutocorrectionTypeNo;
    [_formBox addSubview:_titleField];
    _descField = [[UITextField alloc] initWithFrame:CGRectMake(12.0f, 272.0f, iw, 38.0f)];
    _descField.borderStyle = UITextBorderStyleRoundedRect;
    _descField.placeholder = TR(@"Description", @"Descriere");
    _descField.font = TRFont(14.0f, NO);
    _descField.autocorrectionType = UITextAutocorrectionTypeNo;
    [_formBox addSubview:_descField];
    UILabel *catLabel = TRLabel(TR(@"Category", @"Categorie"), TRFont(11.0f, YES), TRTextMid());
    catLabel.frame = CGRectMake(12.0f, 320.0f, iw, 16.0f);
    [_formBox addSubview:catLabel];
    NSMutableArray *catTitles = [NSMutableArray array];
    for (NSString *value in _categories) {
        if ([value isEqualToString:@"nature"]) [catTitles addObject:TR(@"Nature", @"Natură")];
        else if ([value isEqualToString:@"autumn"]) [catTitles addObject:TR(@"Autumn", @"Toamnă")];
        else if ([value isEqualToString:@"city"]) [catTitles addObject:TR(@"City", @"Oraș")];
        else [catTitles addObject:TR(@"Food", @"Mâncare")];
    }
    _categoryControl = [[UISegmentedControl alloc] initWithItems:catTitles];
    _categoryControl.frame = CGRectMake(12.0f, 340.0f, iw, 30.0f);
    _categoryControl.selectedSegmentIndex = 0;
    [_formBox addSubview:_categoryControl];
    _errorLabel = TRLabel(@"", TRFont(12.0f, NO), TRRGB(200, 32, 32));
    _errorLabel.frame = CGRectMake(12.0f, 376.0f, iw, 32.0f);
    _errorLabel.hidden = YES;
    [_formBox addSubview:_errorLabel];
    _publishBtn = TRButton(TR(@"Publish on TRILORA", @"Publică pe TRILORA"), TRPink(), [UIColor whiteColor], 14.0f);
    _publishBtn.frame = CGRectMake(12.0f, 416.0f, iw, 42.0f);
    [_publishBtn addTarget:self action:@selector(publishTapped) forControlEvents:UIControlEventTouchUpInside];
    [_formBox addSubview:_publishBtn];

    _scroll.contentSize = CGSizeMake(w, 210.0f + 472.0f + 20.0f);
}

- (void)pickGallery {
    if (![UIImagePickerController isSourceTypeAvailable:UIImagePickerControllerSourceTypePhotoLibrary]) {
        TRAlert(@"TRILORA", TR(@"No photo library is available on this device.", @"Nu există o galerie foto disponibilă pe acest dispozitiv."));
        return;
    }
    UIImagePickerController *picker = [[UIImagePickerController alloc] init];
    picker.sourceType = UIImagePickerControllerSourceTypePhotoLibrary;
    picker.delegate = self;
    [self presentModalViewController:picker animated:YES];
}

- (void)pickCamera {
    if (![UIImagePickerController isSourceTypeAvailable:UIImagePickerControllerSourceTypeCamera]) {
        TRAlert(@"TRILORA", TR(@"No camera is available on this device.", @"Nu există o cameră disponibilă pe acest dispozitiv."));
        return;
    }
    UIImagePickerController *picker = [[UIImagePickerController alloc] init];
    picker.sourceType = UIImagePickerControllerSourceTypeCamera;
    picker.delegate = self;
    [self presentModalViewController:picker animated:YES];
}

- (void)pickAudio {
    TRAlert(@"TRILORA", TR(@"Audio upload needs a document picker, which is not available in this iOS 5 compatible build. Use the website or the Android app for audio and video uploads.", @"Încărcarea audio are nevoie de un selector de documente, care nu există în această versiune compatibilă cu iOS 5. Folosește site-ul sau aplicația Android pentru încărcări audio și video."));
}

- (void)pickVideo {
    TRAlert(@"TRILORA", TR(@"Video upload needs a media picker, which is not available in this iOS 5 compatible build. Use the website or the Android app for audio and video uploads.", @"Încărcarea video are nevoie de un selector media, care nu există în această versiune compatibilă cu iOS 5. Folosește site-ul sau aplicația Android pentru încărcări audio și video."));
}

- (void)imagePickerController:(UIImagePickerController *)picker didFinishPickingMediaWithInfo:(NSDictionary *)info {
    UIImage *image = [info objectForKey:UIImagePickerControllerOriginalImage];
    [picker dismissModalViewControllerAnimated:YES];
    if (!image) {
        TRAlert(@"TRILORA", TR(@"Could not read the selected photo.", @"Nu am putut citi fotografia selectată."));
        return;
    }
    UIImage *small = TRResizeImage(image, 1280.0f);
    NSData *data = UIImageJPEGRepresentation(small, 0.85f);
    if (!data || data.length == 0) {
        TRAlert(@"TRILORA", TR(@"Could not read the selected photo.", @"Nu am putut citi fotografia selectată."));
        return;
    }
    if (data.length > 6 * 1024 * 1024) {
        TRAlert(@"TRILORA", TR(@"The photo is larger than 6 MB.", @"Fotografia depășește 6 MB."));
        return;
    }
    _pickedImage = small;
    _pickedData = data;
    _preview.image = small;
    _selectedLabel.text = [NSString stringWithFormat:TR(@"Selected: ios-photo.jpg (%@ · Image)", @"Selectat: ios-photo.jpg (%@ · Imagine)"), TRHumanSize((long long)data.length)];
    _formBox.hidden = NO;
    _errorLabel.hidden = YES;
    [_scroll setContentOffset:CGPointMake(0.0f, 150.0f) animated:YES];
}

- (void)imagePickerControllerDidCancel:(UIImagePickerController *)picker {
    [picker dismissModalViewControllerAnimated:YES];
}

- (void)publishTapped {
    if (_busy) return;
    if (!_pickedData) {
        TRAlert(@"TRILORA", TR(@"Choose a photo first.", @"Alege mai întâi o fotografie."));
        return;
    }
    NSString *title = [_titleField.text stringByTrimmingCharactersInSet:[NSCharacterSet whitespaceAndNewlineCharacterSet]];
    NSString *desc = [_descField.text stringByTrimmingCharactersInSet:[NSCharacterSet whitespaceAndNewlineCharacterSet]];
    if (title.length == 0 || desc.length == 0) {
        _errorLabel.text = TR(@"Title and description are required.", @"Titlul și descrierea sunt obligatorii.");
        _errorLabel.hidden = NO;
        return;
    }
    if (TRToken().length == 0) {
        TRAlert(@"TRILORA", TR(@"Sign in to upload.", @"Intră în cont pentru a încărca."));
        return;
    }
    NSInteger idx = _categoryControl.selectedSegmentIndex;
    NSString *category = (idx >= 0 && (NSUInteger)idx < _categories.count) ? [_categories objectAtIndex:(NSUInteger)idx] : @"nature";
    NSString *base64 = TRBase64Encode(_pickedData);
    _busy = YES;
    _errorLabel.hidden = YES;
    [_publishBtn setTitle:TR(@"Publishing…", @"Se publică…") forState:UIControlStateNormal];
    _publishBtn.enabled = NO;
    NSDictionary *body = [NSDictionary dictionaryWithObjectsAndKeys:
        @"image", @"type",
        title, @"title",
        desc, @"description",
        category, @"category",
        [NSNumber numberWithInt:0], @"duration",
        @"ios-photo.jpg", @"fileName",
        @"image/jpeg", @"mimeType",
        base64, @"fileBase64",
        nil];
    [[TriloraApi shared] post:@"/media" body:body completion:^(id json, NSError *error) {
        _busy = NO;
        _publishBtn.enabled = YES;
        [_publishBtn setTitle:TR(@"Publish on TRILORA", @"Publică pe TRILORA") forState:UIControlStateNormal];
        if (!error && [json isKindOfClass:[NSDictionary class]]) {
            NSDictionary *payload = (NSDictionary *)json;
            [[TriloraStore shared] applyPayload:payload];
            NSString *createdId = TRStr(payload, @"createdId");
            if (createdId.length > 0) {
                UINavigationController *nav = self.navigationController;
                NSMutableArray *stack = [NSMutableArray arrayWithArray:nav.viewControllers];
                if (stack.count > 0) [stack removeLastObject];
                [stack addObject:[[TriloraMediaDetailViewController alloc] initWithMediaId:createdId]];
                [nav setViewControllers:stack animated:YES];
            } else {
                [self.navigationController popViewControllerAnimated:YES];
            }
        } else {
            NSString *message = error.localizedDescription ? error.localizedDescription : @"";
            if (error.code == 413) message = TR(@"The photo is larger than 6 MB.", @"Fotografia depășește 6 MB.");
            else if (error.code == 415) message = TR(@"This file type is not supported.", @"Acest tip de fișier nu este acceptat.");
            else if (message.length == 0) message = TR(@"Upload failed. Try again.", @"Încărcarea a eșuat. Încearcă din nou.");
            _errorLabel.text = message;
            _errorLabel.hidden = NO;
        }
    }];
}

- (void)goBack {
    [self.navigationController popViewControllerAnimated:YES];
}

- (BOOL)shouldAutorotateToInterfaceOrientation:(UIInterfaceOrientation)orientation {
    return orientation == UIInterfaceOrientationPortrait;
}

@end
